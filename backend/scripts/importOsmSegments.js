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

async function importOsmSegments() {
    let client;
    let transactionStarted = false;

    try {
        // 1. OSM dosyasini oku
        const filePath = path.join(
            __dirname,
            '../data/avcilar_merkez_roads.json'
        );

        const osmData = JSON.parse(
            fs.readFileSync(filePath, 'utf8')
        );

        const ways = osmData.elements.filter(
            element => element.type === 'way'
        );

        console.log('\n=== OSM SEGMENT AKTARIMI ===\n');
        console.log('Toplam OSM yolu:', ways.length);

        client = await pool.connect();

        // 2. Kullanici kontrolu
        const userResult = await client.query(`
            SELECT current_user AS username;
        `);

        if (
            userResult.rows[0].username !==
            'guvenli_koridor_importer'
        ) {
            throw new Error('Yanlis veritabani kullanicisi.');
        }

        await client.query('BEGIN');
        transactionStarted = true;

        // 3. Veritabanindaki node kimliklerini al
        const nodeResult = await client.query(`
            SELECT id, osm_node_id
            FROM road_nodes;
        `);

        const nodeMap = new Map();

        for (const node of nodeResult.rows) {
            nodeMap.set(
                String(node.osm_node_id),
                node.id
            );
        }

        let inserted = 0;
        let skipped = 0;
        let missingNodes = 0;
        let restrictedWays = 0;
        let candidateSegments = 0;

        // 4. OSM yollarini isle
        for (const way of ways) {
            const tags = way.tags || {};
            const wayNodes = way.nodes || [];

            candidateSegments += Math.max(
                0, wayNodes.length - 1
            );

            // Acik yaya erisim kisitlamalari
            const footAllowed = [
                'yes', 'designated', 'permissive'
            ].includes(tags.foot);

            if (
                ['no', 'private', 'use_sidepath']
                    .includes(tags.foot) ||
                (
                    ['no', 'private'].includes(tags.access) &&
                    !footAllowed
                )
            ) {
                restrictedWays++;
                skipped += Math.max(0, wayNodes.length - 1);
                continue;
            }

            const roadName = tags.name || null;
            const roadType = tags.highway || 'unknown';

            // 5. Ardisik node'lardan segment olustur
            for (let i = 0; i < wayNodes.length - 1; i++) {
                const sourceId = nodeMap.get(
                    String(wayNodes[i])
                );

                const targetId = nodeMap.get(
                    String(wayNodes[i + 1])
                );

                if (!sourceId || !targetId) {
                    missingNodes++;
                    continue;
                }

                if (sourceId === targetId) {
                    skipped++;
                    continue;
                }

                // 6. Geometri ve uzunluk hesapla
                const result = await client.query(`
                    WITH segment_data AS (
                        SELECT ST_MakeLine(
                            source.location,
                            target.location
                        ) AS geom
                        FROM road_nodes AS source
                        CROSS JOIN road_nodes AS target
                        WHERE source.id = $2
                          AND target.id = $3
                    )
                    INSERT INTO road_segments (
                        osm_way_id,
                        source_node_id,
                        target_node_id,
                        road_name,
                        road_type,
                        geometry,
                        length_m,
                        risk_score
                    )
                    SELECT
                        $1,
                        $2,
                        $3,
                        $4,
                        $5,
                        geom,
                        ST_Length(geom::geography),
                        NULL
                    FROM segment_data
                    WHERE ST_Length(geom::geography) > 0
                      AND NOT EXISTS (
                          SELECT 1
                          FROM road_segments
                          WHERE osm_way_id = $1
                            AND source_node_id = $2
                            AND target_node_id = $3
                      );
                `, [
                    way.id,
                    sourceId,
                    targetId,
                    roadName,
                    roadType
                ]);

                if (result.rowCount === 1) {
                    inserted++;
                } else {
                    skipped++;
                }
            }
        }

        // 7. Eksik node kontrolu
        if (missingNodes > 0) {
            throw new Error(
                `Eksik node baglantisi: ${missingNodes}`
            );
        }

        // 8. Kayit sayisini ve uzunlugu kontrol et
        const countResult = await client.query(`
            SELECT
                COUNT(*) AS total_segments,
                COALESCE(SUM(length_m), 0) AS total_length_m
            FROM road_segments;
        `);

        await client.query('COMMIT');
        transactionStarted = false;

        console.log('\n=== AKTARIM SONUCLARI ===\n');

        console.table({
            totalOsmWays: ways.length,
            candidateSegments,
            insertedSegments: inserted,
            skippedSegments: skipped,
            restrictedWays,
            missingNodes,
            databaseTotal: Number(
                countResult.rows[0].total_segments
            ),
            totalLengthKm: (
                Number(countResult.rows[0].total_length_m)
                / 1000
            ).toFixed(2)
        });

        console.log(
            '\nSEGMENT AKTARIMI BASARIYLA TAMAMLANDI.'
        );

    } catch (error) {
        if (client && transactionStarted) {
            await client.query('ROLLBACK');
        }

        console.error(
            '\nSegment aktarim hatasi:',
            error.message
        );

        process.exitCode = 1;

    } finally {
        if (client) {
            client.release();
        }

        await pool.end();
    }
}

importOsmSegments();