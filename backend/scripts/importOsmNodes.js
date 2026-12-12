const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

require('dotenv').config({
    path: path.join(__dirname, '../.env.importer'),
    override: true
});

const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectionTimeoutMillis: 5000
});

async function importOsmNodes() {
    let client;

    try {
        // 1. OSM JSON dosyasini oku
        const filePath = path.join(
            __dirname,
            '../data/avcilar_merkez_roads.json'
        );

        const rawData = fs.readFileSync(filePath, 'utf8');
        const osmData = JSON.parse(rawData);

        const nodes = osmData.elements.filter(
            element => element.type === 'node'
        );

        console.log('\n=== OSM NODE AKTARIMI ===\n');
        console.log('Toplam node:', nodes.length);

        // 2. Verileri dogrula
        if (nodes.length === 0) {
            throw new Error('Aktarilacak node bulunamadi.');
        }

        for (const node of nodes) {
            if (
                !Number.isSafeInteger(node.id) ||
                !Number.isFinite(node.lat) ||
                !Number.isFinite(node.lon) ||
                Math.abs(node.lat) > 90 ||
                Math.abs(node.lon) > 180
            ) {
                throw new Error(
                    `Gecersiz node verisi: ${node.id}`
                );
            }
        }

        // 3. Veritabani baglantisini al
        client = await pool.connect();

        const userResult = await client.query(`
            SELECT current_user AS username;
        `);

        if (
            userResult.rows[0].username !==
            'guvenli_koridor_importer'
        ) {
            throw new Error('Yanlis veritabani kullanicisi.');
        }

        // 4. Transaction baslat
        await client.query('BEGIN');

        let inserted = 0;
        let skipped = 0;

        // 5. Node verilerini aktar
        for (const node of nodes) {
            const result = await client.query(`
                INSERT INTO road_nodes (
                    osm_node_id,
                    location
                )
                VALUES (
                    $1,
                    ST_SetSRID(
                        ST_MakePoint($2, $3),
                        4326
                    )
                )
                ON CONFLICT (osm_node_id)
                DO NOTHING;
            `, [
                node.id,
                node.lon,
                node.lat
            ]);

            if (result.rowCount === 1) {
                inserted++;
            } else {
                skipped++;
            }
        }

        // 6. Veritabani kayitlarini kontrol et
        const countResult = await client.query(`
            SELECT COUNT(*) AS total
            FROM road_nodes;
        `);

        // 7. Islemleri kalici hale getir
        await client.query('COMMIT');

        console.log('\n=== AKTARIM SONUCLARI ===\n');

        console.table({
            totalOsmNodes: nodes.length,
            insertedNodes: inserted,
            skippedNodes: skipped,
            databaseTotal: Number(
                countResult.rows[0].total
            )
        });

        console.log('\nNODE AKTARIMI BASARIYLA TAMAMLANDI.');

    } catch (error) {
        if (client) {
            await client.query('ROLLBACK');
        }

        console.error('\nNode aktarim hatasi:', error.message);
        process.exitCode = 1;

    } finally {
        if (client) {
            client.release();
        }

        await pool.end();
    }
}

importOsmNodes();