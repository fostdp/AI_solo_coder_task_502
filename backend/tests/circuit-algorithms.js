class CircuitAlgorithms {
  static findConnectionPoint(comp, x, y, threshold = 25) {
    if (comp.type === 'battery') {
      if (Math.abs(x - comp.x) < threshold && Math.abs(y - (comp.y - 50)) < threshold) {
        return { x: comp.x, y: comp.y - 50 };
      }
      if (Math.abs(x - comp.x) < threshold && Math.abs(y - (comp.y + 50)) < threshold) {
        return { x: comp.x, y: comp.y + 50 };
      }
    } else if (comp.type === 'bulb') {
      if (Math.abs(x - comp.x) < threshold && Math.abs(y - (comp.y - 45)) < threshold) {
        return { x: comp.x, y: comp.y - 45 };
      }
      if (Math.abs(x - comp.x) < threshold && Math.abs(y - (comp.y + 45)) < threshold) {
        return { x: comp.x, y: comp.y + 45 };
      }
    } else if (comp.type === 'switch') {
      if (Math.abs(x - (comp.x - 15)) < threshold && Math.abs(y - (comp.y - 15)) < threshold) {
        return { x: comp.x - 15, y: comp.y - 15 };
      }
      if (Math.abs(x - (comp.x + 15)) < threshold && Math.abs(y - (comp.y + 15)) < threshold) {
        return { x: comp.x + 15, y: comp.y + 15 };
      }
    } else if (comp.type === 'resistor') {
      if (Math.abs(x - (comp.x - 35)) < threshold && Math.abs(y - comp.y) < threshold) {
        return { x: comp.x - 35, y: comp.y };
      }
      if (Math.abs(x - (comp.x + 35)) < threshold && Math.abs(y - comp.y) < threshold) {
        return { x: comp.x + 35, y: comp.y };
      }
    }
    return null;
  }

  static getComponentConnectionPoints(comp) {
    if (comp.type === 'battery') {
      return [
        { x: comp.x, y: comp.y - 50 },
        { x: comp.x, y: comp.y + 50 }
      ];
    } else if (comp.type === 'bulb') {
      return [
        { x: comp.x, y: comp.y - 45 },
        { x: comp.x, y: comp.y + 45 }
      ];
    } else if (comp.type === 'switch') {
      return [
        { x: comp.x - 15, y: comp.y - 15 },
        { x: comp.x + 15, y: comp.y + 15 }
      ];
    } else if (comp.type === 'resistor') {
      return [
        { x: comp.x - 35, y: comp.y },
        { x: comp.x + 35, y: comp.y }
      ];
    }
    return [];
  }

  static findConnectedNodes(node, components, wires, nodeThreshold = 20) {
    const nodes = [];

    wires.forEach(wire => {
      if (Math.abs(wire.x1 - node.x) < nodeThreshold && Math.abs(wire.y1 - node.y) < nodeThreshold) {
        nodes.push({ x: wire.x2, y: wire.y2 });
      }
      if (Math.abs(wire.x2 - node.x) < nodeThreshold && Math.abs(wire.y2 - node.y) < nodeThreshold) {
        nodes.push({ x: wire.x1, y: wire.y1 });
      }
    });

    components.forEach(comp => {
      if (comp.type === 'switch' && !comp.state) return;

      const connPoints = this.getComponentConnectionPoints(comp);
      connPoints.forEach(conn => {
        if (Math.abs(conn.x - node.x) < nodeThreshold && Math.abs(conn.y - node.y) < nodeThreshold) {
          connPoints.forEach(otherConn => {
            if (otherConn !== conn) {
              nodes.push(otherConn);
            }
          });
        }
      });
    });

    return nodes;
  }

  static findConnectedNodesForShort(node, components, wires, sourceBattery, nodeThreshold = 20) {
    const nodes = [];

    wires.forEach(wire => {
      if (Math.abs(wire.x1 - node.x) < nodeThreshold && Math.abs(wire.y1 - node.y) < nodeThreshold) {
        nodes.push({ node: { x: wire.x2, y: wire.y2 }, passedLoad: false });
      }
      if (Math.abs(wire.x2 - node.x) < nodeThreshold && Math.abs(wire.y2 - node.y) < nodeThreshold) {
        nodes.push({ node: { x: wire.x1, y: wire.y1 }, passedLoad: false });
      }
    });

    components.forEach(comp => {
      if (comp === sourceBattery) return;
      if (comp.type === 'switch' && !comp.state) return;

      const connPoints = this.getComponentConnectionPoints(comp);
      const isLoad = comp.type === 'bulb' || comp.type === 'resistor';

      connPoints.forEach(conn => {
        if (Math.abs(conn.x - node.x) < nodeThreshold && Math.abs(conn.y - node.y) < nodeThreshold) {
          connPoints.forEach(otherConn => {
            if (otherConn !== conn) {
              nodes.push({ node: otherConn, passedLoad: isLoad });
            }
          });
        }
      });
    });

    return nodes;
  }

  static detectShortCircuit(components, wires) {
    const batteries = components.filter(c => c.type === 'battery');

    for (const battery of batteries) {
      const positiveNode = { x: battery.x, y: battery.y - 50 };
      const negativeNode = { x: battery.x, y: battery.y + 50 };

      if (this.hasShortCircuitPath(positiveNode, negativeNode, battery, components, wires)) {
        return true;
      }
    }

    return false;
  }

  static hasShortCircuitPath(node1, node2, sourceBattery, components, wires) {
    const visited = new Set();
    const queue = [{ node: node1, passedLoad: false }];

    while (queue.length > 0) {
      const { node, passedLoad } = queue.shift();
      const key = `${node.x},${node.y}`;

      if (visited.has(key)) continue;
      visited.add(key);

      if (Math.abs(node.x - node2.x) < 15 && Math.abs(node.y - node2.y) < 15) {
        if (!passedLoad) {
          return true;
        }
        continue;
      }

      const connectedNodes = this.findConnectedNodesForShort(node, components, wires, sourceBattery);
      connectedNodes.forEach(conn => {
        const newPassedLoad = passedLoad || conn.passedLoad;
        queue.push({ node: conn.node, passedLoad: newPassedLoad });
      });
    }

    return false;
  }

  static updateConnectedWires(comp, wires, oldX, oldY, dragThreshold = 30) {
    const updatedWires = [...wires];

    updatedWires.forEach(wire => {
      if (Math.abs(wire.x1 - oldX) < dragThreshold && Math.abs(wire.y1 - oldY) < dragThreshold) {
        const conn = this.getConnectionPoint(comp, wire.x1, wire.y1);
        if (conn) {
          wire.x1 = conn.x;
          wire.y1 = conn.y;
        }
      }
      if (Math.abs(wire.x2 - oldX) < dragThreshold && Math.abs(wire.y2 - oldY) < dragThreshold) {
        const conn = this.getConnectionPoint(comp, wire.x2, wire.y2);
        if (conn) {
          wire.x2 = conn.x;
          wire.y2 = conn.y;
        }
      }
    });

    return updatedWires;
  }

  static getConnectionPoint(comp, origX, origY) {
    if (comp.type === 'battery') {
      if (origY < comp.y) return { x: comp.x, y: comp.y - 50 };
      return { x: comp.x, y: comp.y + 50 };
    } else if (comp.type === 'bulb') {
      if (origY < comp.y) return { x: comp.x, y: comp.y - 45 };
      return { x: comp.x, y: comp.y + 45 };
    } else if (comp.type === 'switch') {
      if (origX < comp.x && origY < comp.y) return { x: comp.x - 15, y: comp.y - 15 };
      return { x: comp.x + 15, y: comp.y + 15 };
    } else if (comp.type === 'resistor') {
      if (origX < comp.x) return { x: comp.x - 35, y: comp.y };
      return { x: comp.x + 35, y: comp.y };
    }
    return null;
  }

  static debouncePlace(lastPlaceTime, debounceMs = 100) {
    const now = Date.now();
    if (now - lastPlaceTime < debounceMs) {
      return { shouldPlace: false, newTime: lastPlaceTime };
    }
    return { shouldPlace: true, newTime: now };
  }
}

module.exports = CircuitAlgorithms;