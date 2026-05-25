class CircuitTestSuite {
    constructor() {
        this.tests = [];
        this.results = [];
        this.passed = 0;
        this.failed = 0;
    }

    test(name, fn) {
        this.tests.push({ name, fn });
    }

    assertEqual(actual, expected, message = '') {
        if (actual !== expected) {
            throw new Error(`${message} Expected ${expected}, got ${actual}`);
        }
    }

    assertTrue(condition, message = '') {
        if (!condition) {
            throw new Error(`${message} Expected true, got false`);
        }
    }

    assertFalse(condition, message = '') {
        if (condition) {
            throw new Error(`${message} Expected false, got true`);
        }
    }

    assertNear(actual, expected, tolerance, message = '') {
        if (Math.abs(actual - expected) > tolerance) {
            throw new Error(`${message} Expected ${expected} ± ${tolerance}, got ${actual}`);
        }
    }

    assertNotEmpty(array, message = '') {
        if (!array || array.length === 0) {
            throw new Error(`${message} Expected non-empty array`);
        }
    }

    async run() {
        console.log('🧪 Starting Circuit Test Suite\n');
        this.results = [];
        this.passed = 0;
        this.failed = 0;

        for (const { name, fn } of this.tests) {
            try {
                await fn();
                console.log(`✅ PASS: ${name}`);
                this.results.push({ name, passed: true });
                this.passed++;
            } catch (error) {
                console.log(`❌ FAIL: ${name}`);
                console.log(`   ${error.message}`);
                this.results.push({ name, passed: false, error: error.message });
                this.failed++;
            }
        }

        console.log(`\n📊 Results: ${this.passed} passed, ${this.failed} failed`);
        return { passed: this.passed, failed: this.failed, results: this.results };
    }
}

const suite = new CircuitTestSuite();

suite.test('Terminal connection tolerance - exact position', () => {
    const battery = new Battery(100, 100);
    const terminal = battery.findNearestTerminal(70, 100, 35);
    suite.assertTrue(terminal !== null, 'Should find terminal at exact position');
});

suite.test('Terminal connection tolerance - within 20px', () => {
    const battery = new Battery(100, 100);
    const terminal = battery.findNearestTerminal(75, 105, 35);
    suite.assertTrue(terminal !== null, 'Should find terminal within tolerance');
});

suite.test('Terminal connection tolerance - within 35px (max)', () => {
    const battery = new Battery(100, 100);
    const terminal = battery.findNearestTerminal(70 + 34, 100, 35);
    suite.assertTrue(terminal !== null, 'Should find terminal at max tolerance');
});

suite.test('Terminal connection tolerance - beyond 35px', () => {
    const battery = new Battery(100, 100);
    const terminal = battery.findNearestTerminal(70 + 40, 100, 35);
    suite.assertTrue(terminal === null, 'Should NOT find terminal beyond tolerance');
});

suite.test('Terminal connection tolerance - custom distance', () => {
    const battery = new Battery(100, 100);
    const terminal = battery.findNearestTerminal(70 + 25, 100, 20);
    suite.assertTrue(terminal === null, 'Should respect custom max distance');
});

suite.test('Component unique ID generation', () => {
    const ids = new Set();
    const components = [];
    
    for (let i = 0; i < 100; i++) {
        const bulb = new Bulb(50 + i * 2, 50);
        components.push(bulb);
        ids.add(bulb.id);
    }
    
    suite.assertEqual(ids.size, 100, 'All IDs should be unique');
});

suite.test('Wire unique ID generation', () => {
    const b1 = new Battery(100, 100);
    const b2 = new Bulb(200, 100);
    const ids = new Set();
    
    for (let i = 0; i < 50; i++) {
        const wire = new Wire(b1, 0, b2, 0);
        ids.add(wire.id);
    }
    
    suite.assertEqual(ids.size, 50, 'All wire IDs should be unique');
});

suite.test('Rapid component creation - no ID collision', () => {
    const components = [];
    const startTime = Date.now();
    
    while (Date.now() - startTime < 10) {
        components.push(new Battery(Math.random() * 500, Math.random() * 500));
        components.push(new Bulb(Math.random() * 500, Math.random() * 500));
        components.push(new Switch(Math.random() * 500, Math.random() * 500));
        components.push(new Resistor(Math.random() * 500, Math.random() * 500));
    }
    
    const ids = components.map(c => c.id);
    const uniqueIds = new Set(ids);
    
    suite.assertEqual(uniqueIds.size, components.length, 
        `No ID collisions among ${components.length} components`);
});

suite.test('Simple series circuit - no short circuit', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb = new Bulb(200, 100);
    const sw = new Switch(300, 100);
    sw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb);
    simulator.addComponent(sw);
    
    simulator.addWire(new Wire(battery, 1, bulb, 0));
    simulator.addWire(new Wire(bulb, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertFalse(simulator.shortCircuited, 'Should not detect short circuit with bulb');
});

suite.test('Direct battery connection - short circuit', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const sw = new Switch(200, 100);
    sw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(sw);
    
    simulator.addWire(new Wire(battery, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertTrue(simulator.shortCircuited, 'Should detect short circuit with no resistance');
});

suite.test('Circuit with open switch - no short', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const sw = new Switch(200, 100);
    sw.closed = false;
    
    simulator.addComponent(battery);
    simulator.addComponent(sw);
    
    simulator.addWire(new Wire(battery, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertFalse(simulator.shortCircuited, 'Should not detect short with open switch');
});

suite.test('Parallel circuit - two bulbs no short', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb1 = new Bulb(200, 50);
    const bulb2 = new Bulb(200, 150);
    const sw = new Switch(300, 100);
    sw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb1);
    simulator.addComponent(bulb2);
    simulator.addComponent(sw);
    
    simulator.addWire(new Wire(battery, 1, bulb1, 0));
    simulator.addWire(new Wire(battery, 1, bulb2, 0));
    simulator.addWire(new Wire(bulb1, 1, sw, 0));
    simulator.addWire(new Wire(bulb2, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertFalse(simulator.shortCircuited, 'Parallel bulbs should not cause short circuit');
});

suite.test('Parallel circuit - one bulb shorted', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb = new Bulb(200, 100);
    const sw = new Switch(300, 100);
    const shortWire = new Switch(200, 200);
    sw.closed = true;
    shortWire.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb);
    simulator.addComponent(sw);
    simulator.addComponent(shortWire);
    
    simulator.addWire(new Wire(battery, 1, bulb, 0));
    simulator.addWire(new Wire(battery, 1, shortWire, 0));
    simulator.addWire(new Wire(bulb, 1, sw, 0));
    simulator.addWire(new Wire(shortWire, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertTrue(simulator.shortCircuited, 'Should detect short through parallel path');
});

suite.test('Multiple batteries in series - no short', () => {
    const simulator = new CircuitSimulator();
    const battery1 = new Battery(100, 100);
    const battery2 = new Battery(200, 100);
    const bulb = new Bulb(300, 100);
    const sw = new Switch(400, 100);
    sw.closed = true;
    
    simulator.addComponent(battery1);
    simulator.addComponent(battery2);
    simulator.addComponent(bulb);
    simulator.addComponent(sw);
    
    simulator.addWire(new Wire(battery1, 1, battery2, 0));
    simulator.addWire(new Wire(battery2, 1, bulb, 0));
    simulator.addWire(new Wire(bulb, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery1, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertFalse(simulator.shortCircuited, 'Series batteries with bulb should not short');
});

suite.test('Simple circuit current calculation', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb = new Bulb(200, 100);
    const sw = new Switch(300, 100);
    sw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb);
    simulator.addComponent(sw);
    
    simulator.addWire(new Wire(battery, 1, bulb, 0));
    simulator.addWire(new Wire(bulb, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertNear(bulb.current, 9 / 10, 0.01, 'Should calculate correct Ohm\'s law current');
    suite.assertTrue(bulb.glowIntensity > 0, 'Bulb should glow with current');
});

suite.test('Open switch - zero current', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb = new Bulb(200, 100);
    const sw = new Switch(300, 100);
    sw.closed = false;
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb);
    simulator.addComponent(sw);
    
    simulator.addWire(new Wire(battery, 1, bulb, 0));
    simulator.addWire(new Wire(bulb, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertEqual(bulb.current, 0, 'Current should be zero with open switch');
    suite.assertEqual(bulb.glowIntensity, 0, 'Bulb should not glow');
});

suite.test('Resistor and bulb in series - current calculation', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb = new Bulb(200, 100);
    const resistor = new Resistor(300, 100);
    const sw = new Switch(400, 100);
    sw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb);
    simulator.addComponent(resistor);
    simulator.addComponent(sw);
    
    simulator.addWire(new Wire(battery, 1, bulb, 0));
    simulator.addWire(new Wire(bulb, 1, resistor, 0));
    simulator.addWire(new Wire(resistor, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    const expectedCurrent = 9 / (10 + 20);
    suite.assertNear(bulb.current, expectedCurrent, 0.01, 
        'Should calculate current with total series resistance');
});

suite.test('Component contains point - center', () => {
    const bulb = new Bulb(100, 100);
    suite.assertTrue(bulb.contains(100, 100), 'Center should be inside');
});

suite.test('Component contains point - edge', () => {
    const bulb = new Bulb(100, 100);
    suite.assertTrue(bulb.contains(70, 70), 'Edge should be inside');
});

suite.test('Component contains point - outside', () => {
    const bulb = new Bulb(100, 100);
    suite.assertFalse(bulb.contains(200, 200), 'Far point should be outside');
});

suite.test('Simulator clear - reset state', () => {
    const simulator = new CircuitSimulator();
    simulator.addComponent(new Battery(100, 100));
    simulator.addComponent(new Bulb(200, 100));
    simulator.simulating = true;
    simulator.shortCircuited = true;
    
    simulator.clear();
    
    suite.assertEqual(simulator.components.length, 0, 'Components should be cleared');
    suite.assertEqual(simulator.wires.length, 0, 'Wires should be cleared');
    suite.assertFalse(simulator.simulating, 'Simulating should be reset');
    suite.assertFalse(simulator.shortCircuited, 'Short circuit flag should be reset');
});

suite.test('Loop detection - simple loop', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb = new Bulb(200, 100);
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb);
    simulator.addWire(new Wire(battery, 1, bulb, 0));
    simulator.addWire(new Wire(bulb, 1, battery, 0));
    
    const graph = simulator.buildGraph();
    const loops = simulator.findLoops(graph);
    
    suite.assertTrue(loops.length > 0, 'Should detect at least one loop');
});

suite.test('No simulation when not simulating', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb = new Bulb(200, 100);
    const sw = new Switch(300, 100);
    sw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb);
    simulator.addComponent(sw);
    simulator.addWire(new Wire(battery, 1, bulb, 0));
    simulator.addWire(new Wire(bulb, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    simulator.simulating = false;
    simulator.simulate();
    
    suite.assertEqual(bulb.current, 0, 'No current when not simulating');
});

suite.test('Multiple parallel branches - correct loop count', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb1 = new Bulb(200, 50);
    const bulb2 = new Bulb(200, 100);
    const bulb3 = new Bulb(200, 150);
    const sw = new Switch(300, 100);
    sw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb1);
    simulator.addComponent(bulb2);
    simulator.addComponent(bulb3);
    simulator.addComponent(sw);
    
    simulator.addWire(new Wire(battery, 1, bulb1, 0));
    simulator.addWire(new Wire(battery, 1, bulb2, 0));
    simulator.addWire(new Wire(battery, 1, bulb3, 0));
    simulator.addWire(new Wire(bulb1, 1, sw, 0));
    simulator.addWire(new Wire(bulb2, 1, sw, 0));
    simulator.addWire(new Wire(bulb3, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    const graph = simulator.buildGraph();
    const loops = simulator.findLoops(graph);
    
    suite.assertTrue(loops.length >= 3, 
        `Should detect multiple loops, got ${loops.length}`);
});

suite.test('Switch toggle - state changes', () => {
    const sw = new Switch(100, 100);
    suite.assertFalse(sw.closed, 'Initial state should be open');
    sw.toggle();
    suite.assertTrue(sw.closed, 'Should be closed after toggle');
    sw.toggle();
    suite.assertFalse(sw.closed, 'Should be open after second toggle');
});

suite.test('Bulb glow intensity - current scaling', () => {
    const bulb = new Bulb(100, 100);
    
    bulb.update(0.1);
    suite.assertNear(bulb.glowIntensity, 0.02, 0.01, 'Low current = dim glow');
    
    bulb.update(0.5);
    suite.assertNear(bulb.glowIntensity, 0.1, 0.01, 'Medium current = medium glow');
    
    bulb.update(1.0);
    suite.assertNear(bulb.glowIntensity, 0.2, 0.01, 'High current = bright glow');
    
    bulb.update(10);
    suite.assertTrue(bulb.glowIntensity <= 1, 'Glow should be capped at 1');
});

suite.test('Wire current animation flow', () => {
    const b1 = new Battery(100, 100);
    const b2 = new Bulb(200, 100);
    const wire = new Wire(b1, 0, b2, 0);
    
    const initialFlow = wire.currentFlow;
    wire.update(0.5);
    const afterFirst = wire.currentFlow;
    wire.update(0.5);
    const afterSecond = wire.currentFlow;
    
    suite.assertTrue(afterFirst > initialFlow, 'Flow should increase with update');
    suite.assertTrue(afterSecond > afterFirst, 'Flow should continue increasing');
});

suite.test('Component terminals - correct positions', () => {
    const battery = new Battery(100, 100);
    const term0 = battery.getTerminalPosition(0);
    const term1 = battery.getTerminalPosition(1);
    
    suite.assertEqual(term0.x, 70, 'Left terminal x position');
    suite.assertEqual(term0.y, 100, 'Left terminal y position');
    suite.assertEqual(term1.x, 130, 'Right terminal x position');
    suite.assertEqual(term1.y, 100, 'Right terminal y position');
});

suite.test('CircuitSimulator - empty circuit', () => {
    const simulator = new CircuitSimulator();
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertFalse(simulator.shortCircuited, 'Empty circuit should not short');
});

suite.test('CircuitSimulator - no battery', () => {
    const simulator = new CircuitSimulator();
    const bulb = new Bulb(100, 100);
    const sw = new Switch(200, 100);
    sw.closed = true;
    
    simulator.addComponent(bulb);
    simulator.addComponent(sw);
    simulator.addWire(new Wire(bulb, 0, sw, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertEqual(bulb.current, 0, 'No battery = no current');
});

suite.test('Graph building - correct connections', () => {
    const simulator = new CircuitSimulator();
    const b1 = new Battery(100, 100);
    const b2 = new Bulb(200, 100);
    
    simulator.addComponent(b1);
    simulator.addComponent(b2);
    simulator.addWire(new Wire(b1, 1, b2, 0));
    
    const graph = simulator.buildGraph();
    
    suite.assertTrue(graph[b1.id].length > 0, 'Battery should have connections');
    suite.assertTrue(graph[b2.id].length > 0, 'Bulb should have connections');
});

suite.test('NEW: Terminal connection tolerance - 60px default', () => {
    const battery = new Battery(100, 100);
    const terminal = battery.findNearestTerminal(70 + 55, 100);
    suite.assertTrue(terminal !== null, 'Should find terminal within 60px default');
});

suite.test('NEW: Terminal connection tolerance - exactly 60px', () => {
    const battery = new Battery(100, 100);
    const terminal = battery.findNearestTerminal(70 + 59, 100, 60);
    suite.assertTrue(terminal !== null, 'Should find terminal at exactly 60px');
});

suite.test('NEW: Terminal connection tolerance - beyond 60px', () => {
    const battery = new Battery(100, 100);
    const terminal = battery.findNearestTerminal(70 + 65, 100, 60);
    suite.assertTrue(terminal === null, 'Should NOT find terminal beyond 60px');
});

suite.test('NEW: Terminal connection tolerance - diagonal distance', () => {
    const battery = new Battery(100, 100);
    const terminal = battery.findNearestTerminal(70 + 40, 100 + 40, 60);
    const distance = Math.sqrt(40*40 + 40*40);
    suite.assertTrue(terminal !== null, `Should find terminal at diagonal distance ${distance.toFixed(1)}px`);
});

suite.test('NEW: hasDirectShortCircuit - simple short detection', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const sw = new Switch(200, 100);
    sw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(sw);
    simulator.addWire(new Wire(battery, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    suite.assertTrue(simulator.hasDirectShortCircuit(battery), 
        'Should detect direct short circuit with hasDirectShortCircuit');
});

suite.test('NEW: hasDirectShortCircuit - no short with bulb', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb = new Bulb(200, 100);
    const sw = new Switch(300, 100);
    sw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb);
    simulator.addComponent(sw);
    simulator.addWire(new Wire(battery, 1, bulb, 0));
    simulator.addWire(new Wire(bulb, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    suite.assertFalse(simulator.hasDirectShortCircuit(battery), 
        'Should not detect short circuit with bulb in path');
});

suite.test('NEW: Complex parallel circuit - no false positive', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb1 = new Bulb(200, 50);
    const bulb2 = new Bulb(200, 150);
    const resistor = new Resistor(200, 250);
    const sw = new Switch(300, 150);
    sw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb1);
    simulator.addComponent(bulb2);
    simulator.addComponent(resistor);
    simulator.addComponent(sw);
    
    simulator.addWire(new Wire(battery, 1, bulb1, 0));
    simulator.addWire(new Wire(battery, 1, bulb2, 0));
    simulator.addWire(new Wire(battery, 1, resistor, 0));
    simulator.addWire(new Wire(bulb1, 1, sw, 0));
    simulator.addWire(new Wire(bulb2, 1, sw, 0));
    simulator.addWire(new Wire(resistor, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertFalse(simulator.shortCircuited, 
        '3 parallel branches should NOT cause false positive short detection');
});

suite.test('NEW: Complex circuit with hidden short', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb1 = new Bulb(200, 50);
    const bulb2 = new Bulb(200, 150);
    const shortSw = new Switch(300, 100);
    const mainSw = new Switch(400, 100);
    shortSw.closed = true;
    mainSw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb1);
    simulator.addComponent(bulb2);
    simulator.addComponent(shortSw);
    simulator.addComponent(mainSw);
    
    simulator.addWire(new Wire(battery, 1, bulb1, 0));
    simulator.addWire(new Wire(bulb1, 1, bulb2, 0));
    simulator.addWire(new Wire(battery, 1, shortSw, 0));
    simulator.addWire(new Wire(shortSw, 1, mainSw, 0));
    simulator.addWire(new Wire(bulb2, 1, mainSw, 0));
    simulator.addWire(new Wire(mainSw, 1, battery, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertTrue(simulator.shortCircuited, 
        'Should detect short through the switch parallel path');
});

suite.test('NEW: Component ID counter increments properly', () => {
    const initialCount = CircuitComponent._idCounter;
    const bulb1 = new Bulb(100, 100);
    const bulb2 = new Bulb(200, 200);
    
    suite.assertTrue(CircuitComponent._idCounter > initialCount, 
        'Counter should increment');
    suite.assertTrue(bulb1.id.includes(`-${initialCount + 1}-`), 
        'First bulb should have counter+1');
    suite.assertTrue(bulb2.id.includes(`-${initialCount + 2}-`), 
        'Second bulb should have counter+2');
});

suite.test('NEW: Wire ID counter increments properly', () => {
    const initialCount = Wire._idCounter;
    const b1 = new Battery(100, 100);
    const b2 = new Bulb(200, 100);
    const wire1 = new Wire(b1, 0, b2, 0);
    const wire2 = new Wire(b1, 1, b2, 1);
    
    suite.assertTrue(Wire._idCounter > initialCount, 
        'Wire counter should increment');
});

suite.test('NEW: Concurrent rapid component creation - stress test', () => {
    const components = [];
    const batchSize = 500;
    
    for (let i = 0; i < batchSize; i++) {
        components.push(new Battery(Math.random() * 500, Math.random() * 500));
        components.push(new Bulb(Math.random() * 500, Math.random() * 500));
        components.push(new Switch(Math.random() * 500, Math.random() * 500));
        components.push(new Resistor(Math.random() * 500, Math.random() * 500));
    }
    
    const ids = components.map(c => c.id);
    const uniqueIds = new Set(ids);
    
    suite.assertEqual(uniqueIds.size, components.length, 
        `No ID collisions among ${components.length} rapidly created components`);
});

suite.test('NEW: Component render order - all components unique', () => {
    const simulator = new CircuitSimulator();
    const components = [
        new Battery(100, 100),
        new Bulb(200, 100),
        new Switch(300, 100),
        new Resistor(400, 100),
        new Bulb(100, 200),
        new Switch(200, 200)
    ];
    
    components.forEach(c => simulator.addComponent(c));
    
    const ids = simulator.components.map(c => c.id);
    const uniqueIds = new Set(ids);
    
    suite.assertEqual(uniqueIds.size, simulator.components.length,
        'All components in simulator should have unique IDs');
});

suite.test('NEW: Mixed circuit - resistors and bulbs no short', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const bulb = new Bulb(200, 100);
    const resistor1 = new Resistor(300, 50);
    const resistor2 = new Resistor(300, 150);
    const sw = new Switch(400, 100);
    sw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(bulb);
    simulator.addComponent(resistor1);
    simulator.addComponent(resistor2);
    simulator.addComponent(sw);
    
    simulator.addWire(new Wire(battery, 1, bulb, 0));
    simulator.addWire(new Wire(bulb, 1, resistor1, 0));
    simulator.addWire(new Wire(bulb, 1, resistor2, 0));
    simulator.addWire(new Wire(resistor1, 1, sw, 0));
    simulator.addWire(new Wire(resistor2, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertFalse(simulator.shortCircuited,
        'Mixed resistors and bulbs should not cause short');
});

suite.test('NEW: Short circuit detection - battery wire only', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    
    simulator.addComponent(battery);
    simulator.addWire(new Wire(battery, 0, battery, 1));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertTrue(simulator.shortCircuited,
        'Direct wire between battery terminals should be short circuit');
});

suite.test('NEW: Multiple batteries - one shorted', () => {
    const simulator = new CircuitSimulator();
    const battery1 = new Battery(100, 100);
    const battery2 = new Battery(100, 200);
    const bulb = new Bulb(200, 100);
    const sw1 = new Switch(300, 100);
    const sw2 = new Switch(200, 200);
    sw1.closed = true;
    sw2.closed = true;
    
    simulator.addComponent(battery1);
    simulator.addComponent(battery2);
    simulator.addComponent(bulb);
    simulator.addComponent(sw1);
    simulator.addComponent(sw2);
    
    simulator.addWire(new Wire(battery1, 1, bulb, 0));
    simulator.addWire(new Wire(bulb, 1, sw1, 0));
    simulator.addWire(new Wire(sw1, 1, battery1, 0));
    
    simulator.addWire(new Wire(battery2, 1, sw2, 0));
    simulator.addWire(new Wire(sw2, 1, battery2, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertTrue(simulator.shortCircuited,
        'Should detect short even when multiple batteries exist and one is shorted');
});

suite.test('NEW: Terminal finding - returns nearest terminal', () => {
    const battery = new Battery(100, 100);
    
    const nearLeft = battery.findNearestTerminal(75, 100);
    suite.assertEqual(nearLeft.terminalIndex, 0, 'Should find left terminal (index 0)');
    
    const nearRight = battery.findNearestTerminal(125, 100);
    suite.assertEqual(nearRight.terminalIndex, 1, 'Should find right terminal (index 1)');
});

suite.test('NEW: Bridge circuit - complex topology no short', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 150);
    const r1 = new Resistor(200, 50);
    const r2 = new Resistor(200, 250);
    const r3 = new Resistor(300, 50);
    const r4 = new Resistor(300, 250);
    const r5 = new Resistor(300, 150);
    const sw = new Switch(400, 150);
    sw.closed = true;
    
    simulator.addComponent(battery);
    simulator.addComponent(r1);
    simulator.addComponent(r2);
    simulator.addComponent(r3);
    simulator.addComponent(r4);
    simulator.addComponent(r5);
    simulator.addComponent(sw);
    
    simulator.addWire(new Wire(battery, 1, r1, 0));
    simulator.addWire(new Wire(battery, 1, r2, 0));
    simulator.addWire(new Wire(r1, 1, r3, 0));
    simulator.addWire(new Wire(r1, 1, r5, 0));
    simulator.addWire(new Wire(r2, 1, r4, 0));
    simulator.addWire(new Wire(r2, 1, r5, 1));
    simulator.addWire(new Wire(r3, 1, sw, 0));
    simulator.addWire(new Wire(r4, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertFalse(simulator.shortCircuited,
        'Bridge circuit with resistors should not be shorted');
});

suite.test('NEW: CircuitEditor lockBodyScroll function exists', () => {
    const canvas = document.createElement('canvas');
    const editor = new CircuitEditor(canvas);
    
    suite.assertTrue(typeof editor._lockBodyScroll === 'function',
        'CircuitEditor should have _lockBodyScroll method');
});

suite.test('NEW: CircuitEditor touch event handlers exist', () => {
    const canvas = document.createElement('canvas');
    const editor = new CircuitEditor(canvas);
    
    suite.assertTrue(typeof editor.onTouchStart === 'function',
        'Should have onTouchStart handler');
    suite.assertTrue(typeof editor.onTouchMove === 'function',
        'Should have onTouchMove handler');
    suite.assertTrue(typeof editor.onTouchEnd === 'function',
        'Should have onTouchEnd handler');
});

suite.test('NEW: Empty circuit - no short detection', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    simulator.addComponent(battery);
    
    simulator.simulating = true;
    simulator.simulate();
    
    suite.assertFalse(simulator.shortCircuited,
        'Battery alone with no wires should not short');
});

suite.test('NEW: Open switch prevents short detection', () => {
    const simulator = new CircuitSimulator();
    const battery = new Battery(100, 100);
    const sw = new Switch(200, 100);
    sw.closed = false;
    
    simulator.addComponent(battery);
    simulator.addComponent(sw);
    simulator.addWire(new Wire(battery, 1, sw, 0));
    simulator.addWire(new Wire(sw, 1, battery, 0));
    
    suite.assertFalse(simulator.hasDirectShortCircuit(battery),
        'Open switch should prevent short circuit detection');
});

async function runTests() {
    console.log('⚡ Circuit Simulation Test Suite\n');
    const results = await suite.run();
    
    console.log('\n' + '='.repeat(50));
    if (results.failed === 0) {
        console.log('🎉 All tests passed!');
    } else {
        console.log(`⚠️  ${results.failed} test(s) failed`);
    }
    console.log('='.repeat(50));
    
    return results;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CircuitTestSuite, runTests };
}
