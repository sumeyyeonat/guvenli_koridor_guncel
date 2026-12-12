const pool = require('./connection');

async function testConnection() {
    try {
        // 1. PostgreSQL baglanti testi
        const dbResult = await pool.query(`
            SELECT
                current_database() AS database,
                current_user AS username,
                NOW() AS server_time;
        `);

        console.log('\n1. PostgreSQL baglantisi basarili.');
        console.table(dbResult.rows);

        // 2. PostGIS baglanti testi
        const postgisResult = await pool.query(`
            SELECT PostGIS_Version() AS version;
        `);

        console.log('\n2. PostGIS baglantisi basarili.');
        console.table(postgisResult.rows);

        // 3. Cografi mesafe testi
        const distanceResult = await pool.query(`
            SELECT ST_Distance(
                ST_SetSRID(
                    ST_MakePoint(28.9802, 41.0084), 4326
                )::geography,
                ST_SetSRID(
                    ST_MakePoint(28.9760, 41.0122), 4326
                )::geography
            ) AS distance_m;
        `);

        console.log('\n3. Cografi mesafe testi basarili.');
        console.table(distanceResult.rows);

        // 4. Tablo erisim testi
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
            const result = await pool.query(
                `SELECT COUNT(*) AS count FROM ${table}`
            );

            results.push({
                table: table,
                count: Number(result.rows[0].count),
                status: 'OK'
            });
        }

        console.log('\n4. Tablo erisim testi basarili.');
        console.table(results);

        console.log('\nTUM TESTLER BASARIYLA TAMAMLANDI.');

    } catch (error) {
        console.error('\nVeritabani test hatasi:');
        console.error(error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

testConnection();