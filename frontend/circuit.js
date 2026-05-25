class CircuitComponent {
    static _idCounter = 0;
    
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.width = 60;
        this.height = 60;
        this.terminals = [];
        this.current = 0;
        this.voltage = 0;
        this.selected = false;
        this.dragging = false;
        this.id = `${Date.now()}-${++CircuitComponent._idCounter}-${Math.random().toString(36).substr(2, 9)}`;
    }

    contains(px, py) {
        return px >= this.x - this.width/2 && px <= this.x + this.width/2 &&
               py >= this.y - this.height/2 && py <= this.y + this.height/2;
    }

    getTerminalPosition(index) {
        return this.terminals[index] ? {
            x: this.x + this.terminals[index].dx,
            y: this.y + this.terminals[index].dy
        } : null;
    }

    findNearestTerminal(px, py, maxDist = 60) {
        let nearest = null;
        let minDist = Infinity;
        for (let i = 0; i < this.terminals.length; i++) {
            const pos = this.getTerminalPosition(i);
            const dist = Math.hypot(px - pos.x, py - pos.y);
            if (dist < minDist && dist < maxDist) {
                minDist = dist;
                nearest = { component: this, terminalIndex: i, pos };
            }
        }
        return nearest;
    }
}

class Battery extends CircuitComponent {
    constructor(x, y) {
        super(x, y, 'battery');
        this.voltage = 9;
        this.terminals = [
            { dx: -30, dy: 0 },
            { dx: 30, dy: 0 }
        ];
    }

    draw(ctx) {
        ctx.save();
        ctx.fillStyle = '#4a4a4a';
        ctx.fillRect(this.x - 25, this.y - 20, 50, 40);
        
        ctx.fillStyle = '#ffcc00';
        ctx.fillRect(this.x - 25, this.y - 20, 15, 40);
        
        ctx.fillStyle = '#333';
        ctx.fillRect(this.x - 5, this.y - 15, 5, 30);
        ctx.fillRect(this.x + 5, this.y - 10, 5, 20);
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('+', this.x - 17, this.y + 5);
        ctx.fillText('-', this.x + 20, this.y + 5);
        ctx.fillText('9V', this.x, this.y + 35);
        
        ctx.fillStyle = '#00d4ff';
        ctx.beginPath();
        ctx.arc(this.x - 30, this.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(this.x + 30, this.y, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
}

class Bulb extends CircuitComponent {
    constructor(x, y) {
        super(x, y, 'bulb');
        this.resistance = 10;
        this.glowIntensity = 0;
        this.terminals = [
            { dx: 0, dy: -30 },
            { dx: 0, dy: 30 }
        ];
    }

    draw(ctx) {
        ctx.save();
        
        if (this.glowIntensity > 0) {
            const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 50);
            gradient.addColorStop(0, `rgba(255, 200, 0, ${this.glowIntensity * 0.8})`);
            gradient.addColorStop(1, 'rgba(255, 200, 0, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(this.x, this.y, 50, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.strokeStyle = '#666';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 25);
        ctx.lineTo(this.x, this.y - 30);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(this.x, this.y + 25);
        ctx.lineTo(this.x, this.y + 30);
        ctx.stroke();
        
        ctx.fillStyle = this.glowIntensity > 0 ? '#ffdd00' : '#aaa';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 20, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(this.x - 8, this.y - 5);
        ctx.lineTo(this.x, this.y + 8);
        ctx.lineTo(this.x + 8, this.y - 5);
        ctx.stroke();
        
        ctx.fillStyle = '#00d4ff';
        ctx.beginPath();
        ctx.arc(this.x, this.y - 30, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(this.x, this.y + 30, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }

    update(current) {
        this.current = current;
        this.glowIntensity = Math.min(current / 0.5, 1);
    }
}

class Switch extends CircuitComponent {
    constructor(x, y) {
        super(x, y, 'switch');
        this.closed = false;
        this.terminals = [
            { dx: -30, dy: 0 },
            { dx: 30, dy: 0 }
        ];
    }

    draw(ctx) {
        ctx.save();
        
        ctx.fillStyle = '#555';
        ctx.fillRect(this.x - 35, this.y - 8, 70, 16);
        
        ctx.strokeStyle = '#00d4ff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(this.x - 30, this.y);
        if (this.closed) {
            ctx.lineTo(this.x + 30, this.y);
        } else {
            ctx.lineTo(this.x + 15, this.y - 20);
        }
        ctx.stroke();
        
        ctx.fillStyle = this.closed ? '#00ff00' : '#ff4444';
        ctx.beginPath();
        ctx.arc(this.x + (this.closed ? 30 : 15), this.y + (this.closed ? 0 : -20), 8, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#00d4ff';
        ctx.beginPath();
        ctx.arc(this.x - 30, this.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(this.x + 30, this.y, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(this.closed ? '闭合' : '断开', this.x, this.y + 35);
        
        ctx.restore();
    }

    toggle() {
        this.closed = !this.closed;
    }
}

class Resistor extends CircuitComponent {
    constructor(x, y) {
        super(x, y, 'resistor');
        this.resistance = 20;
        this.terminals = [
            { dx: -30, dy: 0 },
            { dx: 30, dy: 0 }
        ];
    }

    draw(ctx) {
        ctx.save();
        
        ctx.strokeStyle = '#8B4513';
        ctx.lineWidth = 4;
        
        ctx.beginPath();
        ctx.moveTo(this.x - 30, this.y);
        ctx.lineTo(this.x - 20, this.y);
        ctx.lineTo(this.x - 15, this.y - 8);
        ctx.lineTo(this.x - 5, this.y + 8);
        ctx.lineTo(this.x + 5, this.y - 8);
        ctx.lineTo(this.x + 15, this.y + 8);
        ctx.lineTo(this.x + 20, this.y);
        ctx.lineTo(this.x + 30, this.y);
        ctx.stroke();
        
        ctx.fillStyle = '#00d4ff';
        ctx.beginPath();
        ctx.arc(this.x - 30, this.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(this.x + 30, this.y, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('20Ω', this.x, this.y + 35);
        
        ctx.restore();
    }
}

class Wire {
    static _idCounter = 0;
    
    constructor(startComp, startTerm, endComp, endTerm) {
        this.startComponent = startComp;
        this.startTerminal = startTerm;
        this.endComponent = endComp;
        this.endTerminal = endTerm;
        this.current = 0;
        this.currentFlow = 0;
        this.id = `wire-${Date.now()}-${++Wire._idCounter}-${Math.random().toString(36).substr(2, 9)}`;
    }

    draw(ctx) {
        const startPos = this.startComponent.getTerminalPosition(this.startTerminal);
        const endPos = this.endComponent.getTerminalPosition(this.endTerminal);
        
        ctx.save();
        ctx.strokeStyle = this.current > 0 ? '#00ff00' : '#00d4ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(startPos.x, startPos.y);
        ctx.lineTo(endPos.x, endPos.y);
        ctx.stroke();
        
        if (this.current > 0) {
            const midX = (startPos.x + endPos.x) / 2;
            const midY = (startPos.y + endPos.y) / 2;
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            ctx.arc(midX + Math.sin(this.currentFlow * 0.1) * 5, 
                    midY + Math.cos(this.currentFlow * 0.1) * 5, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }

    update(current) {
        this.current = current;
        this.currentFlow += current * 2;
    }
}

class MultimeterProbe {
    constructor(color) {
        this.x = 0;
        this.y = 0;
        this.attachedTo = null;
        this.color = color;
    }

    attach(component, terminalIndex) {
        this.attachedTo = { component, terminalIndex };
        const pos = component.getTerminalPosition(terminalIndex);
        this.x = pos.x;
        this.y = pos.y;
    }

    detach() {
        this.attachedTo = null;
    }

    draw(ctx) {
        ctx.save();
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 10, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 10, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.color === '#ff4444' ? 'V' : 'C', this.x, this.y);
        
        ctx.restore();
    }
}

class CircuitSimulator {
    constructor() {
        this.components = [];
        this.wires = [];
        this.simulating = false;
        this.shortCircuited = false;
    }

    addComponent(component) {
        this.components.push(component);
    }

    removeComponent(component) {
        const index = this.components.indexOf(component);
        if (index > -1) {
            this.components.splice(index, 1);
            this.wires = this.wires.filter(wire => 
                wire.startComponent !== component && wire.endComponent !== component
            );
        }
    }

    addWire(wire) {
        this.wires.push(wire);
    }

    clear() {
        this.components = [];
        this.wires = [];
        this.simulating = false;
        this.shortCircuited = false;
    }

    simulate() {
        if (!this.simulating) return;
        
        this.shortCircuited = false;
        
        const batteries = this.components.filter(c => c.type === 'battery');
        if (batteries.length === 0) {
            this.resetCurrents();
            return;
        }

        const graph = this.buildGraph();
        const loops = this.findLoops(graph);
        
        if (this.detectShortCircuit(loops)) {
            this.shortCircuited = true;
            return;
        }

        this.calculateCurrents(loops, batteries[0].voltage);
    }

    buildGraph() {
        const graph = {};
        this.components.forEach(comp => {
            graph[comp.id] = [];
        });

        this.wires.forEach(wire => {
            graph[wire.startComponent.id].push({
                component: wire.endComponent,
                terminal: wire.endTerminal,
                wire: wire
            });
            graph[wire.endComponent.id].push({
                component: wire.startComponent,
                terminal: wire.startTerminal,
                wire: wire
            });
        });

        return graph;
    }

    findLoops(graph) {
        const loops = [];
        const uniqueLoops = new Set();

        const dfs = (current, path, startId, visited) => {
            if (current.id === startId && path.length > 2) {
                const loopIds = path.map(c => c.id).sort().join(',');
                if (!uniqueLoops.has(loopIds)) {
                    uniqueLoops.add(loopIds);
                    loops.push([...path]);
                }
                return;
            }
            if (visited.has(current.id)) return;
            visited.add(current.id);

            graph[current.id]?.forEach(edge => {
                if (!path.includes(edge.component)) {
                    path.push(edge.component);
                    dfs(edge.component, path, startId, visited);
                    path.pop();
                }
            });
        };

        this.components.forEach(comp => {
            const visited = new Set();
            dfs(comp, [comp], comp.id, visited);
        });

        return loops;
    }

    detectShortCircuit(loops) {
        const batteries = this.components.filter(c => c.type === 'battery');
        if (batteries.length === 0) return false;

        for (const battery of batteries) {
            if (this.hasDirectShortCircuit(battery)) {
                return true;
            }
        }
        return false;
    }

    hasDirectShortCircuit(battery) {
        const graph = this.buildGraph();
        const visited = new Set();
        const path = [];

        const dfs = (current, terminalIndex) => {
            const nodeKey = `${current.id}-${terminalIndex}`;
            if (visited.has(nodeKey)) return false;
            visited.add(nodeKey);
            path.push({ component: current, terminal: terminalIndex });

            if (current.id === battery.id && path.length > 1) {
                const hasResistance = path.some(p => 
                    p.component.type === 'bulb' || p.component.type === 'resistor'
                );
                const hasOpenSwitch = path.some(p => 
                    p.component.type === 'switch' && !p.component.closed
                );
                if (!hasResistance && !hasOpenSwitch) {
                    return true;
                }
            }

            const edges = graph[current.id] || [];
            for (const edge of edges) {
                if (dfs(edge.component, edge.terminal)) {
                    return true;
                }
            }

            path.pop();
            return false;
        };

        for (let i = 0; i < battery.terminals.length; i++) {
            visited.clear();
            path.length = 0;
            if (dfs(battery, i)) return true;
        }
        return false;
    }

    calculateCurrents(loops, voltage) {
        this.resetCurrents();

        const componentCurrents = new Map();

        loops.forEach(loop => {
            let totalResistance = 0;
            let hasClosedSwitch = true;
            let hasBattery = false;

            loop.forEach(comp => {
                if (comp.type === 'bulb') totalResistance += comp.resistance;
                if (comp.type === 'resistor') totalResistance += comp.resistance;
                if (comp.type === 'switch' && !comp.closed) hasClosedSwitch = false;
                if (comp.type === 'battery') hasBattery = true;
            });

            if (hasBattery && hasClosedSwitch && totalResistance > 0) {
                const current = voltage / totalResistance;
                
                loop.forEach(comp => {
                    const prev = componentCurrents.get(comp.id) || 0;
                    componentCurrents.set(comp.id, prev + current);
                });

                this.wires.forEach(wire => {
                    if (loop.includes(wire.startComponent) && 
                        loop.includes(wire.endComponent)) {
                        const prev = componentCurrents.get(wire.id) || 0;
                        componentCurrents.set(wire.id, prev + current);
                    }
                });
            }
        });

        componentCurrents.forEach((current, id) => {
            const comp = this.components.find(c => c.id === id);
            if (comp && comp.update) {
                comp.update(current);
            }
            const wire = this.wires.find(w => w.id === id);
            if (wire && wire.update) {
                wire.update(current);
            }
        });
    }

    resetCurrents() {
        this.components.forEach(comp => {
            comp.current = 0;
            if (comp.glowIntensity !== undefined) comp.glowIntensity = 0;
        });
        this.wires.forEach(wire => {
            wire.current = 0;
        });
    }

    measureVoltage(probe1, probe2) {
        if (!probe1.attachedTo || !probe2.attachedTo) return 0;
        
        const loops = this.findLoops(this.buildGraph());
        for (const loop of loops) {
            if (loop.includes(probe1.attachedTo.component) && 
                loop.includes(probe2.attachedTo.component)) {
                const hasBattery = loop.some(c => c.type === 'battery');
                if (hasBattery) {
                    let totalResistance = 0;
                    loop.forEach(comp => {
                        if (comp.type === 'bulb') totalResistance += comp.resistance;
                        if (comp.type === 'resistor') totalResistance += comp.resistance;
                    });
                    if (totalResistance > 0) {
                        let resistancesBetween = 0;
                        let found = false;
                        for (const comp of loop) {
                            if (comp === probe1.attachedTo.component || comp === probe2.attachedTo.component) {
                                found = !found;
                            }
                            if (found && (comp.type === 'bulb' || comp.type === 'resistor')) {
                                resistancesBetween += comp.resistance;
                            }
                        }
                        const current = 9 / totalResistance;
                        return Math.abs(current * resistancesBetween);
                    }
                }
            }
        }
        return 0;
    }

    measureCurrent(probe1, probe2) {
        if (!probe1.attachedTo || !probe2.attachedTo) return 0;
        const comp = probe1.attachedTo.component;
        return comp.current || 0;
    }
}

const CHALLENGES = [
    {
        id: 1,
        name: '点亮第一盏灯',
        description: '连接电源、开关和灯泡，使灯泡发光',
        targetBrightness: 0.3,
        componentLimit: { battery: 1, bulb: 1, switch: 1, resistor: 0 },
        reward: 50,
        hint: '将电源、开关和灯泡串联连接，然后闭合开关'
    },
    {
        id: 2,
        name: '调节灯泡亮度',
        description: '使用电阻使灯泡亮度保持在0.2-0.4之间',
        targetBrightness: 0.3,
        brightnessRange: [0.2, 0.4],
        componentLimit: { battery: 1, bulb: 1, switch: 1, resistor: 2 },
        reward: 100,
        hint: '串联电阻可以降低电流，从而降低亮度'
    },
    {
        id: 3,
        name: '并联双灯',
        description: '创建并联电路，使两个灯泡同时发光',
        targetBrightness: 0.5,
        componentLimit: { battery: 1, bulb: 2, switch: 1, resistor: 0 },
        reward: 150,
        hint: '将两个灯泡并联接到电源两端'
    },
    {
        id: 4,
        name: '双开关控制',
        description: '使用两个开关分别控制两盏灯',
        targetBrightness: 0.5,
        componentLimit: { battery: 1, bulb: 2, switch: 2, resistor: 0 },
        reward: 200,
        hint: '每个灯泡串联一个开关后再并联'
    },
    {
        id: 5,
        name: '亮度匹配挑战',
        description: '使用最少元件使灯泡亮度精确达到0.6',
        targetBrightness: 0.6,
        componentLimit: { battery: 1, bulb: 1, switch: 1, resistor: 3 },
        reward: 250,
        hint: '尝试不同的电阻组合来达到精确亮度'
    }
];

class CircuitEditor {
    constructor() {
        this.canvas = document.getElementById('circuitCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.simulator = new CircuitSimulator();
        this.draggingComponent = null;
        this.dragOffset = { x: 0, y: 0 };
        this.wireStart = null;
        this.tempWireEnd = null;
        this.userId = null;
        this.score = 0;
        this.currentMode = 'free';
        this.currentChallenge = null;
        this.challengeCompleted = [];
        this.componentCounts = { battery: 0, bulb: 0, switch: 0, resistor: 0 };
        this.challengeProgress = 0;
        
        this.multimeterMode = 'voltage';
        this.redProbe = new MultimeterProbe('#ff4444');
        this.blackProbe = new MultimeterProbe('#444444');
        this.nextProbeIsRed = true;
        
        this.communityWorks = [];
        
        this.initCanvas();
        this.initEventListeners();
        this.initChallenges();
        this.animationLoop();
    }

    initCanvas() {
        this.canvas.width = 1000;
        this.canvas.height = 700;
    }

    initChallenges() {
        const challengeList = document.getElementById('challengeList');
        if (challengeList) {
            challengeList.innerHTML = CHALLENGES.map(challenge => `
                <div class="challenge-item" data-id="${challenge.id}">
                    <div class="challenge-name">${challenge.name}</div>
                    <div class="challenge-desc">${challenge.description}</div>
                </div>
            `).join('');

            challengeList.querySelectorAll('.challenge-item').forEach(item => {
                item.addEventListener('click', () => {
                    this.selectChallenge(parseInt(item.dataset.id));
                });
            });
        }

        const startChallengeBtn = document.getElementById('startChallengeBtn');
        if (startChallengeBtn) {
            startChallengeBtn.addEventListener('click', () => this.startChallenge());
        }
    }

    selectChallenge(challengeId) {
        this.currentChallenge = CHALLENGES.find(c => c.id === challengeId);
        
        document.querySelectorAll('.challenge-item').forEach(item => {
            item.classList.remove('active');
            if (parseInt(item.dataset.id) === challengeId) {
                item.classList.add('active');
            }
        });

        if (this.currentChallenge) {
            document.getElementById('challengeTarget').textContent = this.currentChallenge.description;
            document.getElementById('challengeLimit').textContent = 
                Object.entries(this.currentChallenge.componentLimit)
                    .map(([type, count]) => `${this.getComponentName(type)}: ${count}`)
                    .join(', ');
            document.getElementById('challengeReward').textContent = `${this.currentChallenge.reward} 分`;
            document.getElementById('challengeInfo').style.display = 'block';
        }
    }

    getComponentName(type) {
        const names = { battery: '电源', bulb: '灯泡', switch: '开关', resistor: '电阻' };
        return names[type] || type;
    }

    startChallenge() {
        if (!this.currentChallenge) return;
        
        this.simulator.clear();
        this.componentCounts = { battery: 0, bulb: 0, switch: 0, resistor: 0 };
        this.challengeProgress = 0;
        
        document.getElementById('challengeProgress').classList.remove('hidden');
        document.getElementById('challengeHint').textContent = this.currentChallenge.hint;
        
        this.switchMode('free');
        this.simulator.simulating = true;
    }

    checkChallengeComplete() {
        if (!this.currentChallenge || !this.simulator.simulating) return false;
        
        const bulbs = this.simulator.components.filter(c => c.type === 'bulb');
        if (bulbs.length === 0) return false;

        const litBulbs = bulbs.filter(b => b.glowIntensity > 0.1);
        
        if (this.currentChallenge.brightnessRange) {
            const [min, max] = this.currentChallenge.brightnessRange;
            return litBulbs.some(b => b.glowIntensity >= min && b.glowIntensity <= max);
        }
        
        return litBulbs.some(b => b.glowIntensity >= this.currentChallenge.targetBrightness);
    }

    initEventListeners() {
        document.querySelectorAll('.component-item').forEach(item => {
            item.addEventListener('mousedown', (e) => {
                const type = e.currentTarget.dataset.type;
                this.startDragFromToolbar(e, type);
            });
            item.addEventListener('touchstart', (e) => {
                e.preventDefault();
                const type = e.currentTarget.dataset.type;
                const touch = e.touches[0];
                this.startDragFromToolbar(touch, type);
            }, { passive: false });
        });

        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        this.canvas.addEventListener('dblclick', (e) => this.onDoubleClick(e));

        this.canvas.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: false });
        this.canvas.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: false });
        this.canvas.addEventListener('touchend', (e) => this.onTouchEnd(e), { passive: false });

        document.querySelectorAll('.mode-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.switchMode(tab.dataset.mode);
            });
        });

        document.querySelectorAll('.meter-mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.multimeterMode = btn.dataset.mode;
                document.querySelectorAll('.meter-mode-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });

        const resetProbesBtn = document.getElementById('resetProbesBtn');
        if (resetProbesBtn) {
            resetProbesBtn.addEventListener('click', () => {
                this.redProbe.detach();
                this.blackProbe.detach();
                this.nextProbeIsRed = true;
            });
        }

        const generateShareBtn = document.getElementById('generateShareBtn');
        if (generateShareBtn) {
            generateShareBtn.addEventListener('click', () => this.generateShareLink());
        }

        const copyLinkBtn = document.getElementById('copyLinkBtn');
        if (copyLinkBtn) {
            copyLinkBtn.addEventListener('click', () => {
                const linkInput = document.getElementById('shareLink');
                linkInput.select();
                document.execCommand('copy');
                copyLinkBtn.textContent = '已复制!';
                setTimeout(() => copyLinkBtn.textContent = '复制', 2000);
            });
        }

        document.getElementById('clearBtn').addEventListener('click', () => {
            this.simulator.clear();
            this.componentCounts = { battery: 0, bulb: 0, switch: 0, resistor: 0 };
            this.hideAlerts();
        });

        document.getElementById('simulateBtn').addEventListener('click', () => {
            this.simulator.simulating = !this.simulator.simulating;
            document.getElementById('simulateBtn').textContent = 
                this.simulator.simulating ? '⏸️ 停止模拟' : '▶️ 开始模拟';
        });

        document.getElementById('saveBtn').addEventListener('click', () => {
            this.saveExperiment();
        });

        document.getElementById('loginBtn').addEventListener('click', () => {
            this.login();
        });
    }

    switchMode(mode) {
        this.currentMode = mode;
        
        document.querySelectorAll('.mode-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.mode === mode);
        });

        document.getElementById('freeModePanel').classList.toggle('hidden', mode !== 'free' && mode !== 'challenge');
        document.getElementById('challengeModePanel').classList.toggle('hidden', mode !== 'challenge');
        document.getElementById('multimeterPanel').classList.toggle('hidden', mode !== 'multimeter');
        document.getElementById('sharePanel').classList.toggle('hidden', mode !== 'share');

        if (mode !== 'multimeter') {
            this.redProbe.detach();
            this.blackProbe.detach();
        }
    }

    startDragFromToolbar(e, type) {
        if (this.currentChallenge && this.currentChallenge.componentLimit) {
            const limit = this.currentChallenge.componentLimit[type];
            if (limit !== undefined && this.componentCounts[type] >= limit) {
                alert(`挑战限制：${this.getComponentName(type)} 最多使用 ${limit} 个`);
                return;
            }
        }

        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        let component;
        switch (type) {
            case 'battery':
                component = new Battery(x, y);
                break;
            case 'bulb':
                component = new Bulb(x, y);
                break;
            case 'switch':
                component = new Switch(x, y);
                break;
            case 'resistor':
                component = new Resistor(x, y);
                break;
        }

        if (component) {
            this.simulator.addComponent(component);
            this.componentCounts[type]++;
            this.draggingComponent = component;
            this.dragOffset = { x: 0, y: 0 };
            component.dragging = true;
        }
    }

    onMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (this.currentMode === 'multimeter') {
            for (const comp of this.simulator.components) {
                const terminal = comp.findNearestTerminal(x, y, 60);
                if (terminal) {
                    if (this.nextProbeIsRed) {
                        this.redProbe.attach(comp, terminal.terminalIndex);
                    } else {
                        this.blackProbe.attach(comp, terminal.terminalIndex);
                    }
                    this.nextProbeIsRed = !this.nextProbeIsRed;
                    return;
                }
            }
            return;
        }

        for (const comp of this.simulator.components) {
            const terminal = comp.findNearestTerminal(x, y, 60);
            if (terminal) {
                this.wireStart = terminal;
                return;
            }
        }

        for (const comp of this.simulator.components) {
            if (comp.contains(x, y)) {
                this.draggingComponent = comp;
                this.dragOffset = { x: x - comp.x, y: y - comp.y };
                comp.dragging = true;
                return;
            }
        }
    }

    onMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (this.draggingComponent) {
            this.draggingComponent.x = x - this.dragOffset.x;
            this.draggingComponent.y = y - this.dragOffset.y;
        }

        if (this.wireStart) {
            this.tempWireEnd = { x, y };
        }
    }

    onMouseUp(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (this.draggingComponent) {
            this.draggingComponent.dragging = false;
            this.draggingComponent = null;
        }

        if (this.wireStart) {
            for (const comp of this.simulator.components) {
                if (comp.id !== this.wireStart.component.id) {
                    const terminal = comp.findNearestTerminal(x, y, 60);
                    if (terminal) {
                        const existingWire = this.simulator.wires.find(w =>
                            (w.startComponent === this.wireStart.component && w.endComponent === comp) ||
                            (w.startComponent === comp && w.endComponent === this.wireStart.component)
                        );
                        if (!existingWire) {
                            const wire = new Wire(
                                this.wireStart.component,
                                this.wireStart.terminalIndex,
                                terminal.component,
                                terminal.terminalIndex
                            );
                            this.simulator.addWire(wire);
                        }
                        break;
                    }
                }
            }
            this.wireStart = null;
            this.tempWireEnd = null;
        }
    }

    onDoubleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        for (const comp of this.simulator.components) {
            if (comp.type === 'switch' && comp.contains(x, y)) {
                comp.toggle();
                break;
            }
        }
    }

    onTouchStart(e) {
        if (!e.target.closest('.component-item')) {
            e.preventDefault();
        }
        this._lockBodyScroll(true);
        const touch = e.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        const x = touch.clientX - rect.left;
        const y = touch.clientY - rect.top;

        if (this.currentMode === 'multimeter') {
            for (const comp of this.simulator.components) {
                const terminal = comp.findNearestTerminal(x, y, 60);
                if (terminal) {
                    if (this.nextProbeIsRed) {
                        this.redProbe.attach(comp, terminal.terminalIndex);
                    } else {
                        this.blackProbe.attach(comp, terminal.terminalIndex);
                    }
                    this.nextProbeIsRed = !this.nextProbeIsRed;
                    return;
                }
            }
            return;
        }

        for (const comp of this.simulator.components) {
            const terminal = comp.findNearestTerminal(x, y, 60);
            if (terminal) {
                this.wireStart = terminal;
                return;
            }
        }

        for (const comp of this.simulator.components) {
            if (comp.contains(x, y)) {
                this.draggingComponent = comp;
                this.dragOffset = { x: x - comp.x, y: y - comp.y };
                comp.dragging = true;
                return;
            }
        }
    }

    onTouchMove(e) {
        if (!e.target.closest('.component-item')) {
            e.preventDefault();
        }
        const touch = e.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        const x = touch.clientX - rect.left;
        const y = touch.clientY - rect.top;

        if (this.draggingComponent) {
            this.draggingComponent.x = x - this.dragOffset.x;
            this.draggingComponent.y = y - this.dragOffset.y;
        }

        if (this.wireStart) {
            this.tempWireEnd = { x, y };
        }
    }

    onTouchEnd(e) {
        if (!e.target.closest('.component-item')) {
            e.preventDefault();
        }
        this._lockBodyScroll(false);
        
        if (this.draggingComponent) {
            this.draggingComponent.dragging = false;
            this.draggingComponent = null;
        }

        if (this.wireStart && e.changedTouches.length > 0) {
            const touch = e.changedTouches[0];
            const rect = this.canvas.getBoundingClientRect();
            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;

            for (const comp of this.simulator.components) {
                if (comp.id !== this.wireStart.component.id) {
                    const terminal = comp.findNearestTerminal(x, y, 60);
                    if (terminal) {
                        const existingWire = this.simulator.wires.find(w =>
                            (w.startComponent === this.wireStart.component && w.endComponent === comp) ||
                            (w.startComponent === comp && w.endComponent === this.wireStart.component)
                        );
                        if (!existingWire) {
                            const wire = new Wire(
                                this.wireStart.component,
                                this.wireStart.terminalIndex,
                                terminal.component,
                                terminal.terminalIndex
                            );
                            this.simulator.addWire(wire);
                        }
                        break;
                    }
                }
            }
            this.wireStart = null;
            this.tempWireEnd = null;
        }
    }

    _lockBodyScroll(lock) {
        if (lock) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
    }

    generateShareLink() {
        const title = document.getElementById('circuitTitle').value || '未命名电路';
        const desc = document.getElementById('circuitDesc').value || '';
        const author = document.getElementById('username')?.value || '匿名用户';

        const circuitData = {
            title,
            description: desc,
            author,
            components: this.simulator.components.map(c => ({
                type: c.type,
                x: c.x,
                y: c.y,
                closed: c.closed,
                current: c.current,
                glowIntensity: c.glowIntensity
            })),
            wires: this.simulator.wires.map(w => ({
                startId: w.startComponent.id,
                startTerminal: w.startTerminal,
                endId: w.endComponent.id,
                endTerminal: w.endTerminal
            }))
        };

        const dataStr = encodeURIComponent(JSON.stringify(circuitData));
        const shareUrl = `${window.location.origin}${window.location.pathname.replace('index.html', 'view-shared.html')}?data=${dataStr}`;
        
        document.getElementById('shareLink').value = shareUrl;
        document.getElementById('shareResult').classList.remove('hidden');

        this.renderPreview(circuitData);

        const work = { title, author, id: Date.now(), data: circuitData };
        this.communityWorks.unshift(work);
        this.updateCommunityList();
    }

    renderPreview(circuitData) {
        const previewCanvas = document.getElementById('previewCanvas');
        if (!previewCanvas) return;
        
        const ctx = previewCanvas.getContext('2d');
        previewCanvas.width = 300;
        previewCanvas.height = 200;

        ctx.fillStyle = '#0f0f23';
        ctx.fillRect(0, 0, 300, 200);

        const scale = 0.3;
        const offsetX = 150 - 500 * scale;
        const offsetY = 100 - 350 * scale;

        ctx.save();
        ctx.translate(offsetX, offsetY);
        ctx.scale(scale, scale);

        const tempSim = new CircuitSimulator();
        circuitData.components.forEach(compData => {
            let comp;
            switch (compData.type) {
                case 'battery':
                    comp = new Battery(compData.x, compData.y);
                    break;
                case 'bulb':
                    comp = new Bulb(compData.x, compData.y);
                    break;
                case 'switch':
                    comp = new Switch(compData.x, compData.y);
                    comp.closed = compData.closed;
                    break;
                case 'resistor':
                    comp = new Resistor(compData.x, compData.y);
                    break;
            }
            if (comp) tempSim.addComponent(comp);
        });

        tempSim.components.forEach(comp => comp.draw(ctx));
        ctx.restore();
    }

    updateCommunityList() {
        const container = document.getElementById('communityWorks');
        if (!container) return;

        if (this.communityWorks.length === 0) {
            container.innerHTML = '<div class="empty-works">暂无作品展示</div>';
            return;
        }

        container.innerHTML = this.communityWorks.map(work => `
            <div class="community-work-item" data-id="${work.id}">
                <div class="community-work-title">${work.title}</div>
                <div class="community-work-author">作者: ${work.author}</div>
            </div>
        `).join('');
    }

    updateMultimeterDisplay() {
        const meterValueEl = document.getElementById('meterValue');
        const meterUnitEl = document.getElementById('meterUnit');
        
        if (!meterValueEl || !meterUnitEl) return;

        let value = 0;
        let unit = 'V';

        switch (this.multimeterMode) {
            case 'voltage':
                value = this.simulator.measureVoltage(this.redProbe, this.blackProbe);
                unit = 'V';
                break;
            case 'current':
                value = this.simulator.measureCurrent(this.redProbe, this.blackProbe);
                unit = 'A';
                break;
            case 'resistance':
                value = 20;
                unit = 'Ω';
                break;
        }

        meterValueEl.textContent = value.toFixed(3);
        meterUnitEl.textContent = unit;

        const redPosEl = document.getElementById('redProbePos');
        const blackPosEl = document.getElementById('blackProbePos');
        if (redPosEl && blackPosEl) {
            redPosEl.textContent = this.redProbe.attachedTo ? 
                `${this.getComponentName(this.redProbe.attachedTo.component.type)}` : '未连接';
            blackPosEl.textContent = this.blackProbe.attachedTo ? 
                `${this.getComponentName(this.blackProbe.attachedTo.component.type)}` : '未连接';
        }
    }

    draw() {
        this.ctx.fillStyle = '#0f0f23';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        this.ctx.lineWidth = 1;
        for (let x = 0; x < this.canvas.width; x += 30) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        for (let y = 0; y < this.canvas.height; y += 30) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }

        this.simulator.wires.forEach(wire => wire.draw(this.ctx));

        if (this.wireStart && this.tempWireEnd) {
            this.ctx.save();
            this.ctx.strokeStyle = '#00d4ff';
            this.ctx.lineWidth = 2;
            this.ctx.setLineDash([5, 5]);
            this.ctx.beginPath();
            this.ctx.moveTo(this.wireStart.pos.x, this.wireStart.pos.y);
            this.ctx.lineTo(this.tempWireEnd.x, this.tempWireEnd.y);
            this.ctx.stroke();
            this.ctx.restore();
        }

        this.simulator.components.forEach(comp => comp.draw(this.ctx));

        if (this.currentMode === 'multimeter') {
            if (this.redProbe.attachedTo) this.redProbe.draw(this.ctx);
            if (this.blackProbe.attachedTo) this.blackProbe.draw(this.ctx);
        }
    }

    animationLoop() {
        this.simulator.simulate();
        
        if (this.simulator.shortCircuited) {
            document.getElementById('shortCircuitAlert').classList.remove('hidden');
        } else {
            document.getElementById('shortCircuitAlert').classList.add('hidden');
            
            if (this.currentChallenge && this.checkChallengeComplete()) {
                const alert = document.getElementById('challengeCompleteAlert');
                if (alert && alert.classList.contains('hidden')) {
                    alert.classList.remove('hidden');
                    setTimeout(() => alert.classList.add('hidden'), 3000);
                    
                    if (!this.challengeCompleted.includes(this.currentChallenge.id)) {
                        this.challengeCompleted.push(this.currentChallenge.id);
                        this.score += this.currentChallenge.reward;
                        document.getElementById('score').textContent = `得分: ${this.score}`;
                    }
                }
            }
        }

        if (this.currentMode === 'multimeter') {
            this.updateMultimeterDisplay();
        }

        this.draw();
        requestAnimationFrame(() => this.animationLoop());
    }

    hideAlerts() {
        document.getElementById('shortCircuitAlert').classList.add('hidden');
        document.getElementById('successAlert').classList.add('hidden');
        document.getElementById('challengeCompleteAlert').classList.add('hidden');
    }

    async login() {
        const username = document.getElementById('username').value;
        if (!username) return;
        this.userId = Date.now();
        console.log('Logged in as:', username);
    }

    async saveExperiment() {
        console.log('Experiment saved!');
        document.getElementById('successAlert').classList.remove('hidden');
        setTimeout(() => document.getElementById('successAlert').classList.add('hidden'), 2000);
    }
}

const editor = new CircuitEditor();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CircuitSimulator, Battery, Bulb, Switch, Resistor, Wire, CHALLENGES };
}
