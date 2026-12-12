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

async function testImporterConnection() {
    try {
        // 1. Baglanti kontrolu
        const connection = await pool.query(`
            SELECT
                current_database() AS database,
                current_user AS username,
                PostGIS_Version() AS postgis_version;
        `);

        console.log('\n=== IMPORTER BAGLANTI TESTI ===\n');
        console.table(connection.rows);

        if (
            connection.rows[0].username !==
            'guvenli_koridor_importer'
        ) {
            throw new Error('Yanlis veritabani kullanicisi.');
        }

        // 2. Tablo yetkilerinin kontrolu
        const tables = [
            'road_nodes',
            'road_segments',
            'street_lights',
            'safe_points',
            'users',
            'danger_reports'
        ];

        const results = [];

        for (const table of tables) {
            const result = await pool.query(`
                SELECT
                    has_table_privilege(
                        current_user, $1, 'SELECT'
                    ) AS can_select,
                    has_table_privilege(
                        current_user, $1, 'INSERT'
                    ) AS can_insert,
                    has_table_privilege(
                        current_user, $1, 'UPDATE'
                    ) AS can_update,
                    has_table_privilege(
                        current_user, $1, 'DELETE'
                    ) AS can_delete;
            `, [`public.${table}`]);

            results.push({
                table,
                ...result.rows[0]
            });
        }

        console.log('\n=== TABLO YETKILERI ===\n');
        console.table(results);

        // 3. Sequence yetkilerinin kontrolu
        const sequences = [
            'road_nodes_id_seq',
            'road_segments_id_seq',
            'street_lights_id_seq',
            'safe_points_id_seq'
        ];

        const sequenceResults = [];

        for (const sequence of sequences) {
            const result = await pool.query(`
                SELECT has_sequence_privilege(
                    current_user, $1, 'USAGE'
                ) AS can_use;
            `, [`public.${sequence}`]);

            sequenceResults.push({
                sequence,
                ...result.rows[0]
            });
        }

        console.log('\n=== SEQUENCE YETKILERI ===\n');
        console.table(sequenceResults);

        // 4. Sonuclari dogrula
        const permissionsValid = results.every((row, index) => {
            const allowed = index < 4;

            return (
                row.can_select === allowed &&
                row.can_insert === allowed &&
                row.can_update === allowed &&
                row.can_delete === false
            );
        });

        const sequencesValid = sequenceResults.every(
            row => row.can_use === true
        );

        if (!permissionsValid || !sequencesValid) {
            throw new Error('Yetkiler beklenen degerlerle uyusmuyor.');
        }

        console.log('\nTUM IMPORTER TESTLERI BASARILI.');

    } catch (error) {
        console.error('\nImporter test hatasi:', error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

testImporterConnection();