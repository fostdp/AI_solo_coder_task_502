const canvas = document.getElementById('circuitCanvas');
const ctx = canvas.getContext('2d');

let components = [];
let wires = [];
let isDragging = false;
let selectedComponent = null;
let selectedWire = null;
let dragOffset = { x: 0, y: 0 };
let isDrawingWire = false;
let wireStart = null;
let circuitActive = false;
let currentAnimation = [];
let isShortCircuit = false;

let currentUser = null;
let currentExperiment = null;
let experiments = [];
let socket = null;

const SERVER_URL = 'http://localhost:5000';

function resizeCanvas() {
  canvas.width = document.getElementById('canvas-container').clientWidth;
  canvas.height = document.getElementById('canvas-container').clientHeight;
  drawGrid();
}

function drawGrid() {
  ctx.strokeStyle = '#2a2a4a';
  ctx.lineWidth = 1;
  const gridSize = 20;
  
  for (let x = 0; x < canvas.width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  
  for (let y = 0; y < canvas.height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

function drawComponents() {
  components.forEach(comp => {
    ctx.save();
    ctx.translate(comp.x, comp.y);
    
    if (comp.type === 'battery') {
      drawBattery(comp);
    } else if (comp.type === 'bulb') {
      drawBulb(comp);
    } else if (comp.type === 'switch') {
      drawSwitch(comp);
    } else if (comp.type === 'resistor') {
      drawResistor(comp);
    }
    
    ctx.restore();
  });
}

function drawBattery(comp) {
  const width = 40;
  const height = 80;
  
  ctx.fillStyle = comp.active ? '#ffd700' : '#333';
  ctx.fillRect(-width/2, -height/2, width/2 - 2, height);
  
  ctx.fillStyle = comp.active ? '#8b4513' : '#555';
  ctx.fillRect(width/2 - 2, -height/2, width/2, height);
  
  ctx.fillStyle = comp.active ? '#fff' : '#888';
  ctx.font = '16px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('+', 0, -height/4);
  ctx.fillText('-', 0, height/4);
  
  drawConnectionPoints(comp, width, height);
}

function drawBulb(comp) {
  const radius = 30;
  
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  
  if (comp.active && comp.hasPower) {
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    gradient.addColorStop(0, '#ffff00');
    gradient.addColorStop(0.5, '#ffaa00');
    gradient.addColorStop(1, '#ff6600');
    ctx.fillStyle = gradient;
  } else {
    ctx.fillStyle = '#444';
  }
  ctx.fill();
  
  ctx.strokeStyle = '#666';
  ctx.lineWidth = 3;
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(0, -radius - 15);
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(0, radius);
  ctx.lineTo(0, radius + 15);
  ctx.stroke();
  
  if (comp.active && comp.hasPower) {
    ctx.beginPath();
    ctx.arc(0, 0, radius + 10, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 0, 0.3)';
    ctx.lineWidth = 8;
    ctx.stroke();
  }
  
  ctx.fillStyle = comp.active && comp.hasPower ? '#ff0' : '#888';
  ctx.font = '24px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('💡', 0, 8);
  
  drawConnectionPoints(comp, radius * 1.5, radius * 1.5);
}

function drawSwitch(comp) {
  const size = 40;
  
  ctx.fillStyle = '#666';
  ctx.fillRect(-size/2, -size/2, size, size);
  
  ctx.fillStyle = '#333';
  ctx.fillRect(-size/2 + 5, -size/2 + 5, size - 10, size - 10);
  
  ctx.strokeStyle = comp.state ? '#0f0' : '#f00';
  ctx.lineWidth = 3;
  
  if (comp.state) {
    ctx.beginPath();
    ctx.moveTo(-size/2 + 10, -size/2 + size/2);
    ctx.lineTo(size/2 - 10, -size/2 + size/2);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(-size/2 + 10, size/2 - 10);
    ctx.lineTo(size/2 - 10, size/2 - 10);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(-size/2 + 10, -size/2 + size/2);
    ctx.lineTo(-size/2 + 10, size/2 - 10);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-size/2 + 10, -size/2 + 10);
    ctx.lineTo(size/2 - 10, -size/2 + size/2);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(-size/2 + 10, size/2 - 10);
    ctx.lineTo(size/2 - 10, size/2 - 10);
    ctx.stroke();
  }
  
  drawConnectionPoints(comp, size, size);
}

function drawResistor(comp) {
  const width = 50;
  const height = 30;
  
  ctx.strokeStyle = comp.active ? '#aaa' : '#555';
  ctx.lineWidth = 4;
  ctx.beginPath();
  
  const segments = 6;
  const segWidth = width / segments;
  
  for (let i = 0; i < segments; i++) {
    const x = -width/2 + i * segWidth;
    if (i % 2 === 0) {
      ctx.moveTo(x, -height/2);
      ctx.lineTo(x + segWidth, height/2);
    } else {
      ctx.moveTo(x, height/2);
      ctx.lineTo(x + segWidth, -height/2);
    }
  }
  ctx.stroke();
  
  ctx.strokeStyle = '#666';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-width/2, 0);
  ctx.lineTo(-width/2 - 15, 0);
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(width/2, 0);
  ctx.lineTo(width/2 + 15, 0);
  ctx.stroke();
  
  drawConnectionPoints(comp, width + 30, height);
}

function drawConnectionPoints(comp, width, height) {
  ctx.fillStyle = comp.active ? '#0f0' : '#888';
  
  if (comp.type === 'battery') {
    ctx.beginPath();
    ctx.arc(0, -height/2 - 10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, height/2 + 10, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (comp.type === 'bulb') {
    ctx.beginPath();
    ctx.arc(0, -45, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 45, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (comp.type === 'switch') {
    ctx.beginPath();
    ctx.arc(-15, -15, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(15, 15, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (comp.type === 'resistor') {
    ctx.beginPath();
    ctx.arc(-35, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(35, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWires() {
  wires.forEach(wire => {
    ctx.beginPath();
    ctx.strokeStyle = wire.active ? '#0f0' : '#666';
    ctx.lineWidth = wire.active ? 4 : 2;
    
    ctx.moveTo(wire.x1, wire.y1);
    
    if (wire.type === 'straight') {
      ctx.lineTo(wire.x2, wire.y2);
    } else {
      const midX = (wire.x1 + wire.x2) / 2;
      ctx.quadraticCurveTo(midX, wire.y1, wire.x2, wire.y2);
    }
    
    ctx.stroke();
    
    if (wire.active && circuitActive) {
      drawCurrentAnimation(wire);
    }
  });
}

function drawCurrentAnimation(wire) {
  const progress = (Date.now() % 2000) / 2000;
  
  const x1 = wire.x1, y1 = wire.y1;
  const x2 = wire.x2, y2 = wire.y2;
  
  let px, py;
  if (wire.type === 'straight') {
    px = x1 + (x2 - x1) * progress;
    py = y1 + (y2 - y1) * progress;
  } else {
    const midX = (x1 + x2) / 2;
    const t = progress;
    px = Math.pow(1-t, 2) * x1 + 2 * (1-t) * t * midX + Math.pow(t, 2) * x2;
    py = Math.pow(1-t, 2) * y1 + 2 * (1-t) * t * y1 + Math.pow(t, 2) * y2;
  }
  
  ctx.beginPath();
  ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#ff0';
  ctx.fill();
  
  ctx.beginPath();
  ctx.arc(px, py, 10, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 0, 0.3)';
  ctx.fill();
}

let mousePos = { x: 0, y: 0 };

const handleMove = (x, y) => {
  mousePos = { x, y };
  
  if (isDragging && selectedComponent) {
    selectedComponent.x = x + dragOffset.x;
    selectedComponent.y = y + dragOffset.y;
    
    updateConnectedWires(selectedComponent);
  }
};

const handleDown = (x, y) => {
  if (isDrawingWire && wireStart) {
    const comp = findComponentAt(x, y);
    if (comp) {
      const conn = findConnectionPoint(comp, x, y);
      if (conn) {
        wires.push({
          x1: wireStart.x,
          y1: wireStart.y,
          x2: conn.x,
          y2: conn.y,
          active: false,
          type: 'straight'
        });
      }
    } else {
      wires.push({
        x1: wireStart.x,
        y1: wireStart.y,
        x2: x,
        y2: y,
        active: false,
        type: 'straight'
      });
    }
    isDrawingWire = false;
    wireStart = null;
    return;
  }
  
  selectedComponent = findComponentAt(x, y);
  
  if (selectedComponent) {
    isDragging = true;
    dragOffset = {
      x: selectedComponent.x - x,
      y: selectedComponent.y - y
    };
  } else {
    const wire = findWireAt(x, y);
    if (wire) {
      selectedWire = wire;
    }
  }
};

const handleUp = () => {
  isDragging = false;
  selectedComponent = null;
  selectedWire = null;
};

canvas.addEventListener('mousemove', (e) => {
  handleMove(
    e.clientX - canvas.getBoundingClientRect().left,
    e.clientY - canvas.getBoundingClientRect().top
  );
});

canvas.addEventListener('mousedown', (e) => {
  handleDown(
    e.clientX - canvas.getBoundingClientRect().left,
    e.clientY - canvas.getBoundingClientRect().top
  );
});

canvas.addEventListener('mouseup', handleUp);

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const touch = e.touches[0];
  handleDown(
    touch.clientX - canvas.getBoundingClientRect().left,
    touch.clientY - canvas.getBoundingClientRect().top
  );
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  if (isDragging) {
    e.preventDefault();
    const touch = e.touches[0];
    handleMove(
      touch.clientX - canvas.getBoundingClientRect().left,
      touch.clientY - canvas.getBoundingClientRect().top
    );
  }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  handleUp();
}, { passive: false });

function findComponentAt(x, y) {
  for (let i = components.length - 1; i >= 0; i--) {
    const comp = components[i];
    const dist = Math.sqrt((comp.x - x) ** 2 + (comp.y - y) ** 2);
    
    if (comp.type === 'battery' && dist < 50) return comp;
    if (comp.type === 'bulb' && dist < 40) return comp;
    if (comp.type === 'switch' && dist < 30) return comp;
    if (comp.type === 'resistor' && dist < 35) return comp;
  }
  return null;
}

function findWireAt(x, y) {
  for (let i = wires.length - 1; i >= 0; i--) {
    const wire = wires[i];
    const dist = pointToLineDistance(x, y, wire.x1, wire.y1, wire.x2, wire.y2);
    if (dist < 10) return wire;
  }
  return null;
}

function pointToLineDistance(px, py, x1, y1, x2, y2) {
  const A = px - x1;
  const B = py - y1;
  const C = x2 - x1;
  const D = y2 - y1;
  
  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;
  
  if (lenSq !== 0) param = dot / lenSq;
  
  let xx, yy;
  
  if (param < 0) {
    xx = x1;
    yy = y1;
  } else if (param > 1) {
    xx = x2;
    yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }
  
  const dx = px - xx;
  const dy = py - yy;
  return Math.sqrt(dx * dx + dy * dy);
}

function findConnectionPoint(comp, x, y) {
  const threshold = 25;
  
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

function updateConnectedWires(comp) {
  const dragThreshold = 30;
  
  wires.forEach(wire => {
    if (Math.abs(wire.x1 - comp.oldX) < dragThreshold && Math.abs(wire.y1 - comp.oldY) < dragThreshold) {
      const conn = getConnectionPoint(comp, wire.x1, wire.y1);
      if (conn) {
        wire.x1 = conn.x;
        wire.y1 = conn.y;
      }
    }
    if (Math.abs(wire.x2 - comp.oldX) < dragThreshold && Math.abs(wire.y2 - comp.oldY) < dragThreshold) {
      const conn = getConnectionPoint(comp, wire.x2, wire.y2);
      if (conn) {
        wire.x2 = conn.x;
        wire.y2 = conn.y;
      }
    }
  });
  
  comp.oldX = comp.x;
  comp.oldY = comp.y;
}

function getConnectionPoint(comp, origX, origY) {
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

let lastPlaceTime = 0;
const PLACE_DEBOUNCE_MS = 100;

document.querySelectorAll('.component-item').forEach(item => {
  const handlePlace = (type, x, y) => {
    const now = Date.now();
    if (now - lastPlaceTime < PLACE_DEBOUNCE_MS) {
      return;
    }
    lastPlaceTime = now;
    
    if (type === 'wire') {
      isDrawingWire = true;
      const comp = findComponentAt(x, y);
      if (comp) {
        const conn = findConnectionPoint(comp, x, y);
        wireStart = conn || { x, y };
      } else {
        wireStart = { x, y };
      }
    } else {
      const newComp = {
        type,
        x,
        y,
        oldX: x,
        oldY: y,
        active: true,
        hasPower: false,
        state: type === 'switch' ? false : null
      };
      components.push(newComp);
    }
  };
  
  item.addEventListener('mousedown', (e) => {
    e.preventDefault();
    handlePlace(item.dataset.type, mousePos.x, mousePos.y);
  });
  
  item.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const x = touch.clientX - canvas.getBoundingClientRect().left;
    const y = touch.clientY - canvas.getBoundingClientRect().top;
    handlePlace(item.dataset.type, x, y);
  });
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  
  const pos = {
    x: e.clientX - canvas.getBoundingClientRect().left,
    y: e.clientY - canvas.getBoundingClientRect().top
  };
  
  const comp = findComponentAt(pos.x, pos.y);
  if (comp) {
    components = components.filter(c => c !== comp);
    wires = wires.filter(w => 
      !(Math.abs(w.x1 - comp.x) < 50 && Math.abs(w.y1 - comp.y) < 50) &&
      !(Math.abs(w.x2 - comp.x) < 50 && Math.abs(w.y2 - comp.y) < 50)
    );
    return;
  }
  
  const wire = findWireAt(pos.x, pos.y);
  if (wire) {
    wires = wires.filter(w => w !== wire);
  }
});

function toggleCircuit() {
  circuitActive = !circuitActive;
  
  if (circuitActive) {
    checkCircuit();
  } else {
    resetCircuit();
  }
  
  document.getElementById('circuit-status').textContent = 
    `电路状态: ${circuitActive ? '闭合' : '断开'}`;
}

function checkCircuit() {
  const batteries = components.filter(c => c.type === 'battery');
  if (batteries.length === 0) {
    showShortCircuit('缺少电源！');
    circuitActive = false;
    return;
  }
  
  const switches = components.filter(c => c.type === 'switch');
  switches.forEach(s => s.state = true);
  
  if (detectShortCircuit()) {
    showShortCircuit('检测到短路！');
    circuitActive = false;
    return;
  }
  
  simulateCircuit();
  
  const bulbs = components.filter(c => c.type === 'bulb');
  const poweredBulbs = bulbs.filter(b => b.hasPower);
  
  if (poweredBulbs.length > 0) {
    calculateScore();
  }
}

function detectShortCircuit() {
  const batteries = components.filter(c => c.type === 'battery');
  
  for (const battery of batteries) {
    const positiveNode = { x: battery.x, y: battery.y - 50 };
    const negativeNode = { x: battery.x, y: battery.y + 50 };
    
    if (hasShortCircuitPath(positiveNode, negativeNode, battery)) {
      return true;
    }
  }
  
  return false;
}

function hasShortCircuitPath(node1, node2, sourceBattery) {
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
    
    const connectedNodes = findConnectedNodesForShort(node, sourceBattery);
    connectedNodes.forEach(conn => {
      const newPassedLoad = passedLoad || conn.passedLoad;
      queue.push({ node: conn.node, passedLoad: newPassedLoad });
    });
  }
  
  return false;
}

function findConnectedNodes(node) {
  const nodes = [];
  const nodeThreshold = 20;
  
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
    
    const connPoints = getComponentConnectionPoints(comp);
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

function findConnectedNodesForShort(node, sourceBattery) {
  const nodes = [];
  const nodeThreshold = 20;
  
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
    
    const connPoints = getComponentConnectionPoints(comp);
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

function getComponentConnectionPoints(comp) {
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

function simulateCircuit() {
  components.forEach(comp => {
    comp.hasPower = false;
  });
  
  wires.forEach(wire => {
    wire.active = false;
  });
  
  const batteries = components.filter(c => c.type === 'battery');
  
  batteries.forEach(battery => {
    const positiveNode = { x: battery.x, y: battery.y - 50 };
    propagatePower(positiveNode);
  });
}

function propagatePower(startNode) {
  const visited = new Set();
  const queue = [startNode];
  
  while (queue.length > 0) {
    const current = queue.shift();
    const key = `${Math.round(current.x)},${Math.round(current.y)}`;
    
    if (visited.has(key)) continue;
    visited.add(key);
    
    wires.forEach(wire => {
      if (Math.abs(wire.x1 - current.x) < 15 && Math.abs(wire.y1 - current.y) < 15) {
        wire.active = true;
        queue.push({ x: wire.x2, y: wire.y2 });
      }
      if (Math.abs(wire.x2 - current.x) < 15 && Math.abs(wire.y2 - current.y) < 15) {
        wire.active = true;
        queue.push({ x: wire.x1, y: wire.y1 });
      }
    });
    
    components.forEach(comp => {
      if (comp.type === 'switch' && !comp.state) return;
      
      const connPoints = getComponentConnectionPoints(comp);
      connPoints.forEach(conn => {
        if (Math.abs(conn.x - current.x) < 15 && Math.abs(conn.y - current.y) < 15) {
          comp.hasPower = true;
          connPoints.forEach(otherConn => {
            if (otherConn !== conn) {
              queue.push(otherConn);
            }
          });
        }
      });
    });
  }
}

function showShortCircuit(message) {
  const alert = document.getElementById('short-circuit-alert');
  alert.textContent = message;
  alert.style.display = 'block';
  
  setTimeout(() => {
    alert.style.display = 'none';
  }, 3000);
}

function resetCircuit() {
  components.forEach(comp => {
    comp.hasPower = false;
    if (comp.type === 'switch') {
      comp.state = false;
    }
  });
  
  wires.forEach(wire => {
    wire.active = false;
  });
  
  isShortCircuit = false;
}

function clearCanvas() {
  components = [];
  wires = [];
  circuitActive = false;
  resetCircuit();
}

function calculateScore() {
  if (!currentExperiment) return;
  
  const bulbs = components.filter(c => c.type === 'bulb');
  const poweredBulbs = bulbs.filter(b => b.hasPower);
  
  let score = 0;
  if (bulbs.length > 0) {
    score = Math.round((poweredBulbs.length / bulbs.length) * 100);
  }
  
  document.getElementById('total-score').textContent = currentUser.totalScore + score;
  
  if (currentUser) {
    submitScore(score);
  }
}

async function submitScore(score) {
  try {
    const response = await fetch(`${SERVER_URL}/api/experiments/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${currentUser.token}`
      },
      body: JSON.stringify({
        experimentId: currentExperiment.id,
        score
      })
    });
    
    const data = await response.json();
    if (data.success) {
      currentUser.totalScore = data.user.totalScore;
      currentUser.unlockedExperiments = data.user.unlockedExperiments;
      document.getElementById('total-score').textContent = currentUser.totalScore;
      loadExperiments();
    }
  } catch (error) {
    console.error('Failed to submit score:', error);
  }
}

async function saveCircuit() {
  if (!currentUser || !currentExperiment) {
    alert('请先登录并选择实验项目');
    return;
  }
  
  const state = {
    components,
    wires,
    experimentId: currentExperiment.id
  };
  
  try {
    await fetch(`${SERVER_URL}/api/experiments/save-state`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${currentUser.token}`
      },
      body: JSON.stringify({
        experimentId: currentExperiment.id,
        state
      })
    });
    
    alert('电路已保存');
  } catch (error) {
    console.error('Failed to save circuit:', error);
  }
}

async function loadCircuit() {
  if (!currentUser) {
    alert('请先登录');
    return;
  }
  
  try {
    const response = await fetch(`${SERVER_URL}/api/experiments/saved-state`, {
      headers: {
        'Authorization': `Bearer ${currentUser.token}`
      }
    });
    
    const data = await response.json();
    if (data) {
      components = data.state.components;
      wires = data.state.wires;
      currentExperiment = experiments.find(e => e.id === data.state.experimentId);
      document.getElementById('current-experiment').textContent = 
        `当前实验: ${currentExperiment?.name || '未知'}`;
    }
  } catch (error) {
    console.error('Failed to load circuit:', error);
  }
}

async function login() {
  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;
  
  try {
    const response = await fetch(`${SERVER_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      currentUser = {
        ...data.user,
        token: data.token
      };
      
      document.getElementById('login-panel').style.display = 'none';
      document.getElementById('register-panel').style.display = 'none';
      document.getElementById('experiment-selector').style.display = 'block';
      document.getElementById('game-ui').style.display = 'block';
      document.getElementById('score-display').style.display = 'block';
      
      document.getElementById('user-info').textContent = `用户: ${currentUser.username}`;
      document.getElementById('total-score').textContent = currentUser.totalScore;
      
      await loadExperiments();
    } else {
      document.getElementById('login-error').textContent = data.message;
    }
  } catch (error) {
    document.getElementById('login-error').textContent = '登录失败';
  }
}

async function register() {
  const username = document.getElementById('register-username').value;
  const password = document.getElementById('register-password').value;
  
  try {
    const response = await fetch(`${SERVER_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      alert('注册成功，请登录');
      showLogin();
    } else {
      document.getElementById('register-error').textContent = data.message;
    }
  } catch (error) {
    document.getElementById('register-error').textContent = '注册失败';
  }
}

function showRegister() {
  document.getElementById('login-panel').style.display = 'none';
  document.getElementById('register-panel').style.display = 'block';
}

function showLogin() {
  document.getElementById('register-panel').style.display = 'none';
  document.getElementById('login-panel').style.display = 'block';
}

async function loadExperiments() {
  try {
    const response = await fetch(`${SERVER_URL}/api/experiments`);
    experiments = await response.json();
    
    const select = document.getElementById('experiment-select');
    select.innerHTML = '<option value="">选择实验项目</option>';
    
    experiments.forEach(exp => {
      const isUnlocked = currentUser?.unlockedExperiments?.includes(exp.id);
      const option = document.createElement('option');
      option.value = exp.id;
      option.textContent = `${exp.name} ${isUnlocked ? '' : '(🔒)'}`;
      option.disabled = !isUnlocked;
      select.appendChild(option);
    });
  } catch (error) {
    console.error('Failed to load experiments:', error);
  }
}

function selectExperiment() {
  const expId = document.getElementById('experiment-select').value;
  currentExperiment = experiments.find(e => e.id === expId);
  
  if (currentExperiment) {
    document.getElementById('current-experiment').textContent = `当前实验: ${currentExperiment.name}`;
    clearCanvas();
  }
}

let currentMode = 'experiment';
let challenges = [];
let currentChallenge = null;
let isMultimeterEnabled = false;
let multimeterProbe = { x: 0, y: 0, active: false };

async function loadChallenges() {
  try {
    const response = await fetch(`${SERVER_URL}/api/challenges`);
    challenges = await response.json();
    
    const select = document.getElementById('challenge-select');
    select.innerHTML = '<option value="">选择挑战</option>';
    
    challenges.forEach(chal => {
      const isUnlocked = currentUser?.unlockedChallenges?.includes(chal.id) || false;
      const option = document.createElement('option');
      option.value = chal.id;
      option.textContent = `${chal.name} ${isUnlocked ? '' : '(🔒)'}`;
      option.disabled = !isUnlocked;
      select.appendChild(option);
    });
  } catch (error) {
    console.error('Failed to load challenges:', error);
  }
}

function setMode(mode) {
  currentMode = mode;
  document.querySelectorAll('.mode-tab').forEach(tab => tab.classList.remove('active'));
  document.querySelector(`.mode-tab:nth-child(${mode === 'experiment' ? 1 : mode === 'challenge' ? 2 : 3})`).classList.add('active');
  
  document.getElementById('experiment-select').style.display = mode === 'experiment' ? 'inline-block' : 'none';
  document.getElementById('challenge-select').style.display = mode === 'challenge' ? 'inline-block' : 'none';
  document.getElementById('component-counter').style.display = mode === 'challenge' ? 'block' : 'none';
  document.getElementById('brightness-display').style.display = mode === 'challenge' ? 'block' : 'none';
  
  if (mode === 'challenge') {
    loadChallenges();
  } else if (mode === 'community') {
    loadCommunityCircuits();
  }
  
  clearCanvas();
}

function selectChallenge() {
  const chalId = document.getElementById('challenge-select').value;
  currentChallenge = challenges.find(c => c.id === chalId);
  
  if (currentChallenge) {
    document.getElementById('current-experiment').textContent = `当前挑战: ${currentChallenge.name}`;
    document.getElementById('challenge-target').textContent = 
      typeof currentChallenge.targetBrightness === 'number' 
        ? `目标亮度: ${currentChallenge.targetBrightness}%`
        : `目标亮度: ${JSON.stringify(currentChallenge.targetBrightness)}`;
    updateComponentCounter();
    clearCanvas();
  }
}

function updateComponentCounter() {
  const counts = { battery: 0, bulb: 0, resistor: 0, switch: 0 };
  components.forEach(c => {
    if (counts[c.type] !== undefined) {
      counts[c.type]++;
    }
  });
  
  document.getElementById('count-battery').textContent = counts.battery;
  document.getElementById('count-bulb').textContent = counts.bulb;
  document.getElementById('count-resistor').textContent = counts.resistor;
  document.getElementById('count-switch').textContent = counts.switch;
}

function toggleMultimeter() {
  isMultimeterEnabled = !isMultimeterEnabled;
  document.getElementById('multimeter').classList.toggle('visible', isMultimeterEnabled);
}

function updateMultimeterDisplay() {
  if (!isMultimeterEnabled) return;
  
  const voltage = calculateVoltage(multimeterProbe.x, multimeterProbe.y);
  const current = calculateCurrent();
  
  document.getElementById('multimeter-display').textContent = 
    `电压: ${voltage.toFixed(2)}V | 电流: ${current.toFixed(2)}A`;
}

function calculateVoltage(x, y) {
  let voltage = 0;
  
  const battery = components.find(c => c.type === 'battery');
  if (battery) {
    const dist = Math.sqrt((x - battery.x) ** 2 + (y - battery.y) ** 2);
    const maxDist = 200;
    voltage = Math.max(0, 9 - (dist / maxDist) * 9);
  }
  
  return voltage;
}

function calculateCurrent() {
  const batteries = components.filter(c => c.type === 'battery');
  const resistors = components.filter(c => c.type === 'resistor');
  const bulbs = components.filter(c => c.type === 'bulb');
  
  if (batteries.length === 0) return 0;
  
  const voltage = batteries.length * 9;
  const totalResistance = resistors.length * 10 + bulbs.length * 5;
  
  return totalResistance > 0 ? voltage / totalResistance : 0;
}

function updateBrightnessDisplay() {
  if (currentMode !== 'challenge') return;
  
  const bulbs = components.filter(c => c.type === 'bulb' && c.hasPower);
  const brightness = bulbs.length > 0 ? calculateBrightness(bulbs[0]) : 0;
  
  document.getElementById('brightness-value').textContent = `${brightness}%`;
}

function calculateBrightness(bulb) {
  if (!bulb.hasPower) return 0;
  
  const resistors = components.filter(c => c.type === 'resistor');
  const resistorCount = resistors.length;
  
  const maxBrightness = 100;
  const reductionPerResistor = 15;
  
  let brightness = maxBrightness - resistorCount * reductionPerResistor;
  return Math.max(0, Math.min(100, brightness));
}

async function submitChallenge() {
  if (!currentChallenge || !currentUser) return;
  
  const bulbs = components.filter(c => c.type === 'bulb');
  const brightness = bulbs.length > 0 ? calculateBrightness(bulbs[0]) : 0;
  
  const componentCount = {
    battery: components.filter(c => c.type === 'battery').length,
    bulb: components.filter(c => c.type === 'bulb').length,
    resistor: components.filter(c => c.type === 'resistor').length,
    switch: components.filter(c => c.type === 'switch').length,
    wire: wires.length
  };
  
  try {
    const response = await fetch(`${SERVER_URL}/api/challenges/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${currentUser.token}`
      },
      body: JSON.stringify({
        challengeId: currentChallenge.id,
        brightness,
        componentCount
      })
    });
    
    const data = await response.json();
    if (data.success) {
      alert(`挑战完成！得分: ${data.score}`);
      currentUser.totalScore = data.user.totalScore;
      document.getElementById('total-score').textContent = currentUser.totalScore;
      loadChallenges();
    } else {
      alert('挑战未完成，请调整电路使灯泡达到目标亮度');
    }
  } catch (error) {
    console.error('Failed to submit challenge:', error);
  }
}

function closeChallengePanel() {
  document.getElementById('challenge-panel').classList.remove('visible');
}

function showSharePanel() {
  if (!currentUser) {
    alert('请先登录');
    return;
  }
  document.getElementById('share-panel').classList.add('visible');
}

function closeSharePanel() {
  document.getElementById('share-panel').classList.remove('visible');
  document.getElementById('share-link').textContent = '';
}

async function publishCircuit() {
  const name = document.getElementById('share-name').value;
  const description = document.getElementById('share-desc').value;
  
  if (!name.trim()) {
    alert('请输入电路名称');
    return;
  }
  
  const state = {
    components,
    wires,
    experimentId: currentExperiment?.id || null
  };
  
  try {
    const response = await fetch(`${SERVER_URL}/api/share/publish`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${currentUser.token}`
      },
      body: JSON.stringify({ name, description, circuitState: state })
    });
    
    const data = await response.json();
    if (data.success) {
      document.getElementById('share-link').textContent = `分享链接: ${data.shareId}`;
      document.getElementById('share-link').style.color = '#4CAF50';
    }
  } catch (error) {
    console.error('Failed to publish circuit:', error);
  }
}

function loadCommunityCircuits() {
  fetch(`${SERVER_URL}/api/share`)
    .then(response => response.json())
    .then(data => {
      const list = document.getElementById('community-list');
      list.innerHTML = '';
      
      if (data.circuits.length === 0) {
        list.innerHTML = '<p style="color: #aaa;">暂无分享的电路</p>';
        return;
      }
      
      data.circuits.forEach(circuit => {
        const card = document.createElement('div');
        card.className = 'circuit-card';
        card.innerHTML = `
          <h4>${circuit.name}</h4>
          <p>${circuit.description}</p>
          <div class="meta">作者: ${circuit.authorName} | 点赞: ${circuit.likes} | ${new Date(circuit.createdAt).toLocaleDateString()}</div>
        `;
        card.onclick = () => loadSharedCircuit(circuit.id);
        list.appendChild(card);
      });
    });
}

function showCommunityPanel() {
  document.getElementById('community-panel').classList.add('visible');
  loadCommunityCircuits();
}

function closeCommunityPanel() {
  document.getElementById('community-panel').classList.remove('visible');
}

async function loadSharedCircuit(shareId) {
  try {
    const response = await fetch(`${SERVER_URL}/api/share/${shareId}`);
    const data = await response.json();
    
    if (data) {
      components = data.circuitState.components;
      wires = data.circuitState.wires;
      document.getElementById('community-panel').classList.remove('visible');
      document.getElementById('current-experiment').textContent = `分享电路: ${data.name}`;
    }
  } catch (error) {
    console.error('Failed to load shared circuit:', error);
  }
}

function drawMultimeterProbe() {
  if (!isMultimeterEnabled) return;
  
  ctx.save();
  ctx.beginPath();
  ctx.arc(multimeterProbe.x, multimeterProbe.y, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#f00';
  ctx.fill();
  
  ctx.beginPath();
  ctx.arc(multimeterProbe.x, multimeterProbe.y, 15, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 0, 0, 0.3)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function handleDraw() {
  ctx.fillStyle = '#0f0f1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  drawGrid();
  drawWires();
  drawComponents();
  drawMultimeterProbe();
  
  if (isDrawingWire && wireStart) {
    ctx.beginPath();
    ctx.strokeStyle = '#0f0';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.moveTo(wireStart.x, wireStart.y);
    ctx.lineTo(mousePos.x, mousePos.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  if (isMultimeterEnabled) {
    multimeterProbe.x = mousePos.x;
    multimeterProbe.y = mousePos.y;
    updateMultimeterDisplay();
  }
  
  updateComponentCounter();
  updateBrightnessDisplay();
  
  requestAnimationFrame(handleDraw);
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);
handleDraw();

components.forEach(comp => {
  comp.oldX = comp.x;
  comp.oldY = comp.y;
});

setMode('experiment');