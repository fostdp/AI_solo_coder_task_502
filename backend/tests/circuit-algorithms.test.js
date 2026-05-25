const CircuitAlgorithms = require('./circuit-algorithms');

describe('Circuit Algorithms', () => {
  describe('findConnectionPoint', () => {
    const battery = { type: 'battery', x: 100, y: 100 };
    const bulb = { type: 'bulb', x: 200, y: 200 };
    const switchComp = { type: 'switch', x: 300, y: 300 };
    const resistor = { type: 'resistor', x: 400, y: 400 };

    test('should find battery positive connection point within threshold', () => {
      const result = CircuitAlgorithms.findConnectionPoint(battery, 100, 50);
      expect(result).toEqual({ x: 100, y: 50 });
    });

    test('should find battery negative connection point within threshold', () => {
      const result = CircuitAlgorithms.findConnectionPoint(battery, 100, 150);
      expect(result).toEqual({ x: 100, y: 150 });
    });

    test('should find bulb top connection point within threshold', () => {
      const result = CircuitAlgorithms.findConnectionPoint(bulb, 200, 155);
      expect(result).toEqual({ x: 200, y: 155 });
    });

    test('should find bulb bottom connection point within threshold', () => {
      const result = CircuitAlgorithms.findConnectionPoint(bulb, 200, 245);
      expect(result).toEqual({ x: 200, y: 245 });
    });

    test('should return null when point is outside threshold', () => {
      const result = CircuitAlgorithms.findConnectionPoint(battery, 150, 50);
      expect(result).toBeNull();
    });

    test('should handle edge case at threshold boundary', () => {
      const result = CircuitAlgorithms.findConnectionPoint(battery, 124, 50);
      expect(result).toEqual({ x: 100, y: 50 });
    });

    test('should return null just outside threshold', () => {
      const result = CircuitAlgorithms.findConnectionPoint(battery, 126, 50);
      expect(result).toBeNull();
    });

    test('should find switch top-left connection point', () => {
      const result = CircuitAlgorithms.findConnectionPoint(switchComp, 285, 285);
      expect(result).toEqual({ x: 285, y: 285 });
    });

    test('should find switch bottom-right connection point', () => {
      const result = CircuitAlgorithms.findConnectionPoint(switchComp, 315, 315);
      expect(result).toEqual({ x: 315, y: 315 });
    });

    test('should find resistor left connection point', () => {
      const result = CircuitAlgorithms.findConnectionPoint(resistor, 365, 400);
      expect(result).toEqual({ x: 365, y: 400 });
    });

    test('should find resistor right connection point', () => {
      const result = CircuitAlgorithms.findConnectionPoint(resistor, 435, 400);
      expect(result).toEqual({ x: 435, y: 400 });
    });
  });

  describe('detectShortCircuit', () => {
    test('should detect direct short circuit (battery terminals connected)', () => {
      const battery = { type: 'battery', x: 100, y: 100 };
      const components = [battery];
      const wires = [
        { x1: 100, y1: 50, x2: 100, y2: 150, type: 'straight' }
      ];

      const result = CircuitAlgorithms.detectShortCircuit(components, wires);
      expect(result).toBe(true);
    });

    test('should NOT detect short when path goes through bulb', () => {
      const battery = { type: 'battery', x: 100, y: 100 };
      const bulb = { type: 'bulb', x: 200, y: 100 };
      const components = [battery, bulb];
      const wires = [
        { x1: 100, y1: 50, x2: 200, y2: 55, type: 'straight' },
        { x1: 100, y1: 150, x2: 200, y2: 145, type: 'straight' }
      ];

      const result = CircuitAlgorithms.detectShortCircuit(components, wires);
      expect(result).toBe(false);
    });

    test('should NOT detect short when path goes through resistor', () => {
      const battery = { type: 'battery', x: 100, y: 100 };
      const resistor = { type: 'resistor', x: 200, y: 100 };
      const components = [battery, resistor];
      const wires = [
        { x1: 100, y1: 50, x2: 165, y2: 100, type: 'straight' },
        { x1: 100, y1: 150, x2: 235, y2: 100, type: 'straight' }
      ];

      const result = CircuitAlgorithms.detectShortCircuit(components, wires);
      expect(result).toBe(false);
    });

    test('should detect short in parallel circuit without load', () => {
      const battery = { type: 'battery', x: 100, y: 100 };
      const bulb = { type: 'bulb', x: 200, y: 50 };
      const components = [battery, bulb];
      const wires = [
        { x1: 100, y1: 50, x2: 200, y2: 5, type: 'straight' },
        { x1: 100, y1: 150, x2: 200, y2: 5, type: 'straight' },
        { x1: 200, y1: 95, x2: 200, y2: 150, type: 'straight' }
      ];

      const result = CircuitAlgorithms.detectShortCircuit(components, wires);
      expect(result).toBe(true);
    });

    test('should NOT detect short in valid parallel circuit with loads', () => {
      const battery = { type: 'battery', x: 100, y: 100 };
      const bulb1 = { type: 'bulb', x: 200, y: 50 };
      const bulb2 = { type: 'bulb', x: 200, y: 150 };
      const components = [battery, bulb1, bulb2];
      const wires = [
        { x1: 100, y1: 50, x2: 200, y2: 5, type: 'straight' },
        { x1: 100, y1: 150, x2: 200, y2: 195, type: 'straight' },
        { x1: 200, y1: 95, x2: 200, y2: 105, type: 'straight' }
      ];

      const result = CircuitAlgorithms.detectShortCircuit(components, wires);
      expect(result).toBe(false);
    });

    test('should handle complex multi-loop circuit correctly', () => {
      const battery = { type: 'battery', x: 100, y: 100 };
      const bulb1 = { type: 'bulb', x: 200, y: 100 };
      const bulb2 = { type: 'bulb', x: 300, y: 100 };
      const components = [battery, bulb1, bulb2];
      const wires = [
        { x1: 100, y1: 50, x2: 200, y2: 55, type: 'straight' },
        { x1: 200, y1: 145, x2: 300, y2: 55, type: 'straight' },
        { x1: 300, y1: 145, x2: 100, y2: 150, type: 'straight' }
      ];

      const result = CircuitAlgorithms.detectShortCircuit(components, wires);
      expect(result).toBe(false);
    });

    test('should detect short with switch closed creating direct path', () => {
      const battery = { type: 'battery', x: 100, y: 100 };
      const components = [battery];
      const wires = [
        { x1: 100, y1: 50, x2: 150, y2: 50, type: 'straight' },
        { x1: 150, y1: 50, x2: 150, y2: 150, type: 'straight' },
        { x1: 150, y1: 150, x2: 100, y2: 150, type: 'straight' }
      ];

      const result = CircuitAlgorithms.detectShortCircuit(components, wires);
      expect(result).toBe(true);
    });

    test('should NOT detect short when switch is open', () => {
      const battery = { type: 'battery', x: 100, y: 100 };
      const switchComp = { type: 'switch', x: 150, y: 100, state: false };
      const components = [battery, switchComp];
      const wires = [
        { x1: 100, y1: 50, x2: 135, y2: 85, type: 'straight' },
        { x1: 100, y1: 150, x2: 135, y2: 115, type: 'straight' }
      ];

      const result = CircuitAlgorithms.detectShortCircuit(components, wires);
      expect(result).toBe(false);
    });
  });

  describe('updateConnectedWires', () => {
    test('should update wire connections when component is dragged', () => {
      const battery = { type: 'battery', x: 200, y: 200 };
      const wires = [
        { x1: 100, y1: 100, x2: 100, y2: 150, type: 'straight' },
        { x1: 100, y1: 250, x2: 200, y2: 300, type: 'straight' }
      ];

      const updatedWires = CircuitAlgorithms.updateConnectedWires(battery, wires, 100, 150);

      expect(updatedWires[0].x2).toBe(200);
      expect(updatedWires[0].y2).toBe(150);
    });

    test('should NOT update wires outside drag threshold', () => {
      const battery = { type: 'battery', x: 300, y: 300 };
      const wires = [
        { x1: 100, y1: 100, x2: 100, y2: 150, type: 'straight' }
      ];

      const updatedWires = CircuitAlgorithms.updateConnectedWires(battery, wires, 500, 500);

      expect(updatedWires[0].x2).toBe(100);
      expect(updatedWires[0].y2).toBe(150);
    });

    test('should handle multiple wires connected to same component', () => {
      const bulb = { type: 'bulb', x: 200, y: 200 };
      const wires = [
        { x1: 100, y1: 100, x2: 200, y2: 155, type: 'straight' },
        { x1: 300, y1: 300, x2: 200, y2: 245, type: 'straight' },
        { x1: 400, y1: 400, x2: 200, y2: 155, type: 'straight' }
      ];

      const updatedWires = CircuitAlgorithms.updateConnectedWires(bulb, wires, 200, 200);

      expect(updatedWires[0].x2).toBe(200);
      expect(updatedWires[0].y2).toBe(155);
      expect(updatedWires[1].x2).toBe(200);
      expect(updatedWires[1].y2).toBe(245);
    });
  });

  describe('debouncePlace', () => {
    test('should allow placement when time since last place exceeds debounce', () => {
      const result = CircuitAlgorithms.debouncePlace(Date.now() - 200);
      expect(result.shouldPlace).toBe(true);
    });

    test('should block placement when time since last place is within debounce', () => {
      const lastTime = Date.now() - 50;
      const result = CircuitAlgorithms.debouncePlace(lastTime);
      expect(result.shouldPlace).toBe(false);
      expect(result.newTime).toBe(lastTime);
    });

    test('should update last place time on successful placement', () => {
      const lastTime = Date.now() - 200;
      const result = CircuitAlgorithms.debouncePlace(lastTime);
      expect(result.newTime).toBeGreaterThan(lastTime);
    });

    test('should handle rapid consecutive placements correctly', () => {
      let lastTime = Date.now() - 200;
      const results = [];

      results.push(CircuitAlgorithms.debouncePlace(lastTime).shouldPlace);
      lastTime = Date.now();

      results.push(CircuitAlgorithms.debouncePlace(lastTime).shouldPlace);
      results.push(CircuitAlgorithms.debouncePlace(lastTime).shouldPlace);
      results.push(CircuitAlgorithms.debouncePlace(lastTime).shouldPlace);

      lastTime = Date.now() - 200;
      results.push(CircuitAlgorithms.debouncePlace(lastTime).shouldPlace);

      expect(results).toEqual([true, false, false, false, true]);
    });
  });

  describe('findConnectedNodes', () => {
    test('should find connected nodes through wires', () => {
      const components = [];
      const wires = [
        { x1: 100, y1: 100, x2: 200, y2: 200, type: 'straight' },
        { x1: 200, y1: 200, x2: 300, y2: 300, type: 'straight' }
      ];

      const nodes = CircuitAlgorithms.findConnectedNodes({ x: 100, y: 100 }, components, wires);

      expect(nodes).toContainEqual({ x: 200, y: 200 });
    });

    test('should find connected nodes through components', () => {
      const bulb = { type: 'bulb', x: 200, y: 200 };
      const components = [bulb];
      const wires = [
        { x1: 100, y1: 100, x2: 200, y2: 155, type: 'straight' }
      ];

      const nodes = CircuitAlgorithms.findConnectedNodes({ x: 200, y: 155 }, components, wires);

      expect(nodes).toContainEqual({ x: 200, y: 245 });
    });

    test('should NOT traverse through open switches', () => {
      const switchComp = { type: 'switch', x: 200, y: 200, state: false };
      const components = [switchComp];
      const wires = [
        { x1: 100, y1: 100, x2: 185, y2: 185, type: 'straight' },
        { x1: 215, y1: 215, x2: 300, y2: 300, type: 'straight' }
      ];

      const nodes = CircuitAlgorithms.findConnectedNodes({ x: 185, y: 185 }, components, wires);

      expect(nodes).not.toContainEqual({ x: 215, y: 215 });
    });

    test('should traverse through closed switches', () => {
      const switchComp = { type: 'switch', x: 200, y: 200, state: true };
      const components = [switchComp];
      const wires = [
        { x1: 100, y1: 100, x2: 185, y2: 185, type: 'straight' },
        { x1: 215, y1: 215, x2: 300, y2: 300, type: 'straight' }
      ];

      const nodes = CircuitAlgorithms.findConnectedNodes({ x: 185, y: 185 }, components, wires);

      expect(nodes).toContainEqual({ x: 215, y: 215 });
    });
  });
});