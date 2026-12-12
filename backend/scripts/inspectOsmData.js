const fs = require('fs');
const path = require('path');

try {
    // 1. JSON dosyasinin konumu
    const filePath = path.join(
        __dirname,
        '../data/avcilar_merkez_roads.json'
    );

    // 2. JSON dosyasini oku
    const rawData = fs.readFileSync(filePath, 'utf8');
    const osmData = JSON.parse(rawData);

    if (!Array.isArray(osmData.elements)) {
        throw new Error('Gecersiz OSM veri formati.');
    }

    // 3. Verileri turlerine gore ayir
    const nodes = osmData.elements.filter(
        element => element.type === 'node'
    );

    const ways = osmData.elements.filter(
        element => element.type === 'way'
    );

    const relations = osmData.elements.filter(
        element => element.type === 'relation'
    );

    console.log('\n=== OSM VERI ANALIZI ===\n');

    console.table({
        total: osmData.elements.length,
        nodes: nodes.length,
        ways: ways.length,
        relations: relations.length
    });

    // 4. Yol turlerini say
    const roadTypes = {};

    for (const way of ways) {
        const type = way.tags?.highway || 'unknown';

        roadTypes[type] = (roadTypes[type] || 0) + 1;
    }

    console.log('\n=== YOL TURLERI ===\n');
    console.table(roadTypes);

    // 5. Ornek dugum verisi
    console.log('\n=== ORNEK NODE ===\n');
    console.log(JSON.stringify(nodes[0], null, 2));

    // 6. Ornek yol verisi
    console.log('\n=== ORNEK WAY ===\n');
    console.log(JSON.stringify(ways[0], null, 2));

    // 7. Eksik dugum referanslarini kontrol et
    const nodeIds = new Set(
        nodes.map(node => node.id)
    );

    let missingReferences = 0;
    let invalidCoordinates = 0;
    let candidateSegments = 0;

    for (const node of nodes) {
        if (
            !Number.isFinite(node.lat) ||
            !Number.isFinite(node.lon) ||
            Math.abs(node.lat) > 90 ||
            Math.abs(node.lon) > 180
        ) {
            invalidCoordinates++;
        }
    }

    for (const way of ways) {
        const wayNodes = way.nodes || [];

        candidateSegments += Math.max(
            0, wayNodes.length - 1
        );

        for (const nodeId of wayNodes) {
            if (!nodeIds.has(nodeId)) {
                missingReferences++;
            }
        }
    }

    console.log('\n=== VERI BUTUNLUGU ===\n');

    console.table({
        missingNodeReferences: missingReferences,
        invalidCoordinates: invalidCoordinates,
        candidateSegments: candidateSegments
    });

    if (
        missingReferences === 0 &&
        invalidCoordinates === 0 &&
        nodes.length > 0 &&
        ways.length > 0
    ) {
        console.log('\nOSM VERI KONTROLU BASARILI.');
    } else {
        console.log('\nOSM VERILERI INCELENMELI.');
        process.exitCode = 1;
    }

} catch (error) {
    console.error('Veri okuma hatasi:', error.message);
    process.exitCode = 1;
}