export function createTemperatureGauge() {
    return new LinearGauge({
        renderTo: 'gauge-temperature',
        width: 120,
        height: 400,
        units: "Temperature C",
        minValue: 0,
        startAngle: 90,
        ticksAngle: 180,
        maxValue: 40,
        colorValueBoxRect: "#049faa",
        colorValueBoxRectEnd: "#049faa",
        colorValueBoxBackground: "#f1fbfc",
        valueDec: 2,
        valueInt: 2,
        majorTicks: [
            "0",
            "5",
            "10",
            "15",
            "20",
            "25",
            "30",
            "35",
            "40"
        ],
        minorTicks: 4,
        strokeTicks: true,
        highlights: [
            {
                "from": 0,
                "to": 25,
                "color": "rgba(200, 50, 50, .55)"
            },
            {
                "from": 30,
                "to": 40,
                "color": "rgba(200, 50, 50, .75)"
            }
        ],
        colorPlate: "#fff",
        colorBarProgress: "#CC2936",
        colorBarProgressEnd: "#049faa",
        borderShadowWidth: 0,
        borders: false,
        needleType: "arrow",
        needleWidth: 2,
        needleCircleSize: 7,
        needleCircleOuter: true,
        needleCircleInner: false,
        animationDuration: 1500,
        animationRule: "linear",
        barWidth: 10,
    });
}

export function createPhGauge() {
    // Create canvas element if it doesn't exist
    const container = document.getElementById('gauge-ph');
    if (!container) return null;

    const canvas = document.createElement('canvas');
    container.appendChild(canvas);

    const rect = container.getBoundingClientRect();
    const width = 250;
    const height = 300;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');

    // Water gauge object
    const gauge = {
        canvas: canvas,
        ctx: ctx,
        width: width,
        height: height,
        ph: 0,
        maxPh: 14,
        balls: [],
        animationFrame: null,
        waterLevel: 0,

        // Ball class for animation
        Ball: class {
            constructor(x, y) {
                this.x = x;
                this.y = y;
                this.radius = 6;
                this.vx = (Math.random() - 0.5) * 2;
                this.vy = (Math.random() - 0.5) * 2;
            }

            update(containerWidth, containerHeight) {
                this.x += this.vx;
                this.y += this.vy;

                // Bounce off walls
                if (this.x - this.radius < 30 || this.x + this.radius > containerWidth - 20) {
                    this.vx *= -1;
                }
                if (this.y - this.radius < 70 || this.y + this.radius > containerHeight - 30) {
                    this.vy *= -1;
                }

                // Keep within bounds
                this.x = Math.max(30 + this.radius, Math.min(containerWidth - 20 - this.radius, this.x));
                this.y = Math.max(70 + this.radius, Math.min(containerHeight - 30 - this.radius, this.y));
            }

            draw(ctx) {
                ctx.fillStyle = '#9D6BFF';
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#7B2FFF';
                ctx.lineWidth = 2;
                ctx.stroke();
            }
        },

        setValue: function(value) {
            this.ph = Math.max(0, Math.min(value, this.maxPh));
            const ballCount = Math.round((this.ph / this.maxPh) * 15);

            // Update ball count
            while (this.balls.length < ballCount) {
                const x = 50 + Math.random() * (this.width - 70);
                const y = 100 + Math.random() * (this.height - 150);
                this.balls.push(new this.Ball(x, y));
            }

            while (this.balls.length > ballCount) {
                this.balls.pop();
            }

            this.waterLevel = (this.ph / this.maxPh) * (this.height - 100) + 70;
        },

        draw: function() {
            // Clear canvas
            this.ctx.fillStyle = '#f0f0f0';
            this.ctx.fillRect(0, 0, this.width, this.height);

            // Draw title
            this.ctx.fillStyle = '#333';
            this.ctx.font = 'bold 18px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('pH Gauge', this.width / 2, 25);

            // Draw water container
            this.ctx.strokeStyle = '#333';
            this.ctx.lineWidth = 3;
            this.ctx.strokeRect(30, 70, this.width - 50, this.height - 100);

            // Draw water
            this.ctx.fillStyle = 'rgba(123, 47, 255, 0.25)';
            this.ctx.fillRect(30, this.waterLevel, this.width - 50, this.height - this.waterLevel - 30);

            // Draw water surface line
            this.ctx.strokeStyle = '#7B2FFF';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.moveTo(30, this.waterLevel);
            this.ctx.lineTo(this.width - 20, this.waterLevel);
            this.ctx.stroke();

            // Update and draw balls
            for (let i = 0; i < this.balls.length; i++) {
                this.balls[i].update(this.width, this.height);
                this.balls[i].draw(this.ctx);
            }

            // Draw pH value
            this.ctx.fillStyle = '#333';
            this.ctx.font = 'bold 24px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(this.ph.toFixed(2), this.width / 2, this.height - 5);

            this.ctx.fillStyle = '#666';
            this.ctx.font = '14px Arial';
            this.ctx.fillText('pH', this.width / 2, this.height + 15);

            // Draw ball count
            this.ctx.fillStyle = '#7B2FFF';
            this.ctx.font = 'bold 14px Arial';
            this.ctx.textAlign = 'left';
            this.ctx.fillText(`Particles: ${this.balls.length}`, 40, this.height + 35);
        },

        animate: function() {
            this.draw();
            this.animationFrame = requestAnimationFrame(() => this.animate());
        },

        start: function() {
            this.animate();
        },

        stop: function() {
            if (this.animationFrame) {
                cancelAnimationFrame(this.animationFrame);
            }
        }
    };

    gauge.start();
    return gauge;
}

export function createTdsGauge() {
    const container = document.getElementById('gauge-tds');
    if (!container) return null;

    const canvas = document.createElement('canvas');
    container.appendChild(canvas);

    const width = 250;
    const height = 300;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const gauge = {
        canvas,
        ctx,
        width,
        height,
        tds: 0,
        maxTds: 2500,
        bubbles: [],
        animationFrame: null,

        Bubble: class {
            constructor(x, y) {
                this.x = x;
                this.y = y;
                this.radius = 6 + Math.random() * 8;
                this.vx = (Math.random() - 0.5) * 1.2;
                this.vy = -0.2 - Math.random() * 0.6;
                this.alpha = 0.4 + Math.random() * 0.4;
            }

            update(containerWidth, containerHeight) {
                this.x += this.vx;
                this.y += this.vy;

                if (this.x - this.radius < 30 || this.x + this.radius > containerWidth - 20) {
                    this.vx *= -1;
                }
                if (this.y + this.radius < 70) {
                    this.y = containerHeight - 35 - Math.random() * 20;
                    this.x = 40 + Math.random() * (containerWidth - 80);
                }
            }

            draw(ctx) {
                const gradient = ctx.createRadialGradient(this.x - this.radius / 4, this.y - this.radius / 4, 1, this.x, this.y, this.radius);
                gradient.addColorStop(0, `rgba(255, 255, 255, ${this.alpha})`);
                gradient.addColorStop(0.4, `rgba(255, 224, 178, ${this.alpha})`);
                gradient.addColorStop(1, `rgba(217, 119, 6, ${this.alpha * 0.8})`);

                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(this.alpha + 0.2, 1)})`;
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        },

        setValue(value) {
            this.tds = Math.max(0, Math.min(value, this.maxTds));
            const bubbleCount = Math.round((this.tds / this.maxTds) * 16);

            while (this.bubbles.length < bubbleCount) {
                const x = 40 + Math.random() * (this.width - 80);
                const y = 100 + Math.random() * (this.height - 140);
                this.bubbles.push(new this.Bubble(x, y));
            }

            while (this.bubbles.length > bubbleCount) {
                this.bubbles.pop();
            }
        },

        draw() {
            this.ctx.fillStyle = '#fffaf3';
            this.ctx.fillRect(0, 0, this.width, this.height + 10);

            this.ctx.fillStyle = '#333';
            this.ctx.font = 'bold 18px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('TDS Gauge', this.width / 2, 25);

            this.ctx.strokeStyle = '#B45309';
            this.ctx.lineWidth = 3;
            this.ctx.strokeRect(30, 70, this.width - 50, this.height - 100);

            this.ctx.fillStyle = 'rgba(255, 224, 178, 0.2)';
            this.ctx.fillRect(30, 70, this.width - 50, this.height - 100);

            for (let i = 0; i < this.bubbles.length; i++) {
                this.bubbles[i].update(this.width, this.height);
                this.bubbles[i].draw(this.ctx);
            }

            this.ctx.fillStyle = '#333';
            this.ctx.font = 'bold 24px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(this.tds.toFixed(0), this.width / 2, this.height - 5);

            this.ctx.fillStyle = '#B45309';
            this.ctx.font = 'bold 14px Arial';
            this.ctx.textAlign = 'left';
            this.ctx.fillText(`Particles: ${this.bubbles.length}`, 40, this.height + 30);
        },

        animate() {
            this.draw();
            this.animationFrame = requestAnimationFrame(() => this.animate());
        },

        start() {
            this.animate();
        },

        stop() {
            if (this.animationFrame) {
                cancelAnimationFrame(this.animationFrame);
            }
        }
    };

    gauge.start();
    return gauge;
}
