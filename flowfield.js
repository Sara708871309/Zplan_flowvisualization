class FlowFieldVisualization {
    constructor() {
        this.canvas = document.getElementById('flowCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.timeSlider = document.getElementById('timeSlider');
        this.timeValue = document.getElementById('timeValue');
        this.playBtn = document.getElementById('playBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resetBtn = document.getElementById('resetBtn');

        // 设置canvas尺寸
        this.canvas.width = 1000;
        this.canvas.height = 600;

        // 流场参数
        this.resolution = 15; // 减小网格分辨率，使流场更细腻
        this.cols = Math.floor(this.canvas.width / this.resolution);
        this.rows = Math.floor(this.canvas.height / this.resolution);
        this.flowField = [];
        
        // 粒子参数
        this.particles = [];
        this.particleCount = 4000; // 进一步增加粒子数量
        this.trailLength = 12; // 调整拖尾长度
        
        // 动画参数
        this.time = 0;
        this.isPlaying = false;
        this.animationId = null;
        this.maxTime = 150; // 增加时间范围，使流场变化更丰富
        
        // 流速范围
        this.maxSpeed = 4; // 调整最大速度，使流场更稳定
        
        // 流场数据显示控制
        this.showFlowData = false;
        
        this.init();
    }

    init() {
        this.initFlowField();
        this.initParticles();
        this.setupEventListeners();
        this.draw();
    }

    initFlowField() {
        this.flowField = [];
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                const angle = this.calculateFlowAngle(x, y, this.time);
                this.flowField.push(angle);
            }
        }
    }

    calculateFlowAngle(x, y, time) {
        // 生成随时间变化的流场，使用正弦和余弦函数创建复杂的流动模式
        const scale = 0.01; // 减小尺度，使流场更连续
        const timeScale = 0.01;
        const noise1 = Math.sin(x * scale + time * timeScale) * Math.cos(y * scale + time * timeScale);
        const noise2 = Math.sin(y * scale + time * timeScale * 1.5) * Math.cos(x * scale + time * timeScale * 0.7);
        const noise3 = Math.sin((x + y) * scale * 0.5 + time * timeScale * 2);
        return (noise1 + noise2 + noise3) * Math.PI * 0.5;
    }

    initParticles() {
        this.particles = [];
        for (let i = 0; i < this.particleCount; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                vx: 0,
                vy: 0,
                trail: [],
                speed: 0
            });
        }
    }

    setupEventListeners() {
        this.playBtn.addEventListener('click', () => this.play());
        this.pauseBtn.addEventListener('click', () => this.pause());
        this.resetBtn.addEventListener('click', () => this.reset());
        
        // 添加显示/隐藏流场数据的按钮事件
        this.toggleFlowBtn = document.getElementById('toggleFlowBtn');
        this.toggleFlowBtn.addEventListener('click', () => {
            this.showFlowData = !this.showFlowData;
        });
        
        this.timeSlider.addEventListener('input', (e) => {
            this.time = parseInt(e.target.value);
            this.timeValue.textContent = this.time;
            this.initFlowField();
            this.initParticles();
        });
    }

    getFlowVector(x, y) {
        const col = Math.floor(x / this.resolution);
        const row = Math.floor(y / this.resolution);
        
        if (col >= 0 && col < this.cols && row >= 0 && row < this.rows) {
            const index = row * this.cols + col;
            const angle = this.flowField[index];
            
            // 计算流速大小，随时间和位置变化，使流速变化更平滑
            const speedScale = 0.3 + 0.7 * Math.sin((x + y) * 0.005 + this.time * 0.01);
            const speed = this.maxSpeed * speedScale;
            
            return {
                x: Math.cos(angle) * speed,
                y: Math.sin(angle) * speed,
                speed: speed
            };
        }
        
        return { x: 0, y: 0, speed: 0 };
    }

    updateParticles() {
        for (let particle of this.particles) {
            const flow = this.getFlowVector(particle.x, particle.y);
            
            // 更新粒子速度和位置
            particle.vx = flow.x;
            particle.vy = flow.y;
            particle.speed = flow.speed;
            
            particle.x += particle.vx;
            particle.y += particle.vy;
            
            // 边界处理 - 当粒子超出边界时，重新生成位置，避免拖尾穿过画面
            if (particle.x < 0 || particle.x > this.canvas.width || particle.y < 0 || particle.y > this.canvas.height) {
                particle.x = Math.random() * this.canvas.width;
                particle.y = Math.random() * this.canvas.height;
                particle.trail = []; // 清空拖尾
            } else {
                // 更新拖尾
                particle.trail.push({ x: particle.x, y: particle.y, speed: particle.speed });
                if (particle.trail.length > this.trailLength) {
                    particle.trail.shift();
                }
            }
        }
    }

    getColorBySpeed(speed) {
        const normalizedSpeed = speed / this.maxSpeed;
        
        let r, g, b;
        
        if (normalizedSpeed < 0.2) {
            // 蓝色到青色
            const t = normalizedSpeed / 0.2;
            r = Math.floor(0 + t * 0);
            g = Math.floor(0 + t * 255);
            b = Math.floor(255 - t * 255);
        } else if (normalizedSpeed < 0.4) {
            // 青色到绿色
            const t = (normalizedSpeed - 0.2) / 0.2;
            r = Math.floor(0 + t * 0);
            g = Math.floor(255 + t * 0);
            b = Math.floor(0 + t * 0);
        } else if (normalizedSpeed < 0.6) {
            // 绿色到黄色
            const t = (normalizedSpeed - 0.4) / 0.2;
            r = Math.floor(0 + t * 255);
            g = Math.floor(255 + t * 0);
            b = Math.floor(0 + t * 0);
        } else if (normalizedSpeed < 0.8) {
            // 黄色到橙色
            const t = (normalizedSpeed - 0.6) / 0.2;
            r = Math.floor(255 + t * 0);
            g = Math.floor(255 - t * 100);
            b = Math.floor(0 + t * 0);
        } else {
            // 橙色到红色
            const t = (normalizedSpeed - 0.8) / 0.2;
            r = Math.floor(255 + t * 0);
            g = Math.floor(155 - t * 155);
            b = Math.floor(0 + t * 0);
        }
        
        return `rgb(${r}, ${g}, ${b})`;
    }

    drawParticles() {
        for (let particle of this.particles) {
            if (particle.trail.length < 2) continue;
            
            this.ctx.beginPath();
            this.ctx.moveTo(particle.trail[0].x, particle.trail[0].y);
            
            for (let i = 1; i < particle.trail.length; i++) {
                const point = particle.trail[i];
                this.ctx.lineTo(point.x, point.y);
            }
            
            // 根据粒子当前速度设置颜色
            const color = this.getColorBySpeed(particle.speed);
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 1;
            this.ctx.stroke();
        }
    }
    
    // 绘制流场数据，包括网格和箭头
    drawFlowField() {
        if (!this.showFlowData) return;
        
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        this.ctx.lineWidth = 0.5;
        
        // 绘制网格
        for (let x = 0; x < this.canvas.width; x += this.resolution) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        
        for (let y = 0; y < this.canvas.height; y += this.resolution) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
        
        // 绘制流场箭头
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                const centerX = x * this.resolution + this.resolution / 2;
                const centerY = y * this.resolution + this.resolution / 2;
                
                const flow = this.getFlowVector(centerX, centerY);
                const arrowLength = Math.min(flow.speed * 10, this.resolution * 0.8);
                
                // 箭头起点
                const startX = centerX;
                const startY = centerY;
                
                // 箭头终点
                const endX = startX + flow.x * 10;
                const endY = startY + flow.y * 10;
                
                // 绘制箭头主体
                this.ctx.beginPath();
                this.ctx.moveTo(startX, startY);
                this.ctx.lineTo(endX, endY);
                this.ctx.strokeStyle = this.getColorBySpeed(flow.speed);
                this.ctx.lineWidth = 1.5;
                this.ctx.stroke();
                
                // 绘制箭头头部
                const angle = Math.atan2(flow.y, flow.x);
                const arrowSize = 5;
                
                this.ctx.beginPath();
                this.ctx.moveTo(endX, endY);
                this.ctx.lineTo(
                    endX - arrowSize * Math.cos(angle - Math.PI / 6),
                    endY - arrowSize * Math.sin(angle - Math.PI / 6)
                );
                this.ctx.moveTo(endX, endY);
                this.ctx.lineTo(
                    endX - arrowSize * Math.cos(angle + Math.PI / 6),
                    endY - arrowSize * Math.sin(angle + Math.PI / 6)
                );
                this.ctx.stroke();
                
                // 显示流速数值
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
                this.ctx.font = '8px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(flow.speed.toFixed(1), centerX, centerY - 10);
            }
        }
    }

    draw() {
        // 半透明背景，产生拖尾效果，调整透明度使拖尾更平滑
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.updateParticles();
        this.drawParticles();
        this.drawFlowField(); // 绘制流场数据
        
        if (this.isPlaying) {
            this.time++;
            if (this.time > this.maxTime) {
                this.time = 0;
            }
            
            this.timeSlider.value = this.time;
            this.timeValue.textContent = this.time;
            this.initFlowField();
        }
        
        this.animationId = requestAnimationFrame(() => this.draw());
    }

    play() {
        this.isPlaying = true;
    }

    pause() {
        this.isPlaying = false;
    }

    reset() {
        this.isPlaying = false;
        this.time = 0;
        this.timeSlider.value = this.time;
        this.timeValue.textContent = this.time;
        this.initFlowField();
        this.initParticles();
    }
}

// 初始化应用
window.addEventListener('DOMContentLoaded', () => {
    new FlowFieldVisualization();
});