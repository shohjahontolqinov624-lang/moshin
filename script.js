class CarGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        
        this.gameRunning = true;
        this.score = 0;
        this.distance = 0;
        this.bestScore = localStorage.getItem('bestCarScore') || 0;
        
        // Mashina parametrlari
        this.car = {
            x: this.canvas.width / 2,
            y: this.canvas.height - 150,
            width: 40,
            height: 80,
            speed: 0,
            maxSpeed: 12,
            acceleration: 0.3,
            deceleration: 0.15,
            rotation: 0,
            jumping: false,
            jumpHeight: 0,
            jumpSpeed: 0
        };
        
        // Yo‘l parametrlari
        this.road = {
            width: 300,
            lanes: 3,
            markings: [],
            speed: 2
        };
        
        // To‘siqlar va coin-lar
        this.obstacles = [];
        this.coins = [];
        this.particles = [];
        
        // Yoqilg‘i
        this.fuel = 100;
        this.fuelConsumption = 0.05;
        
        this.keys = {};
        this.lastTime = 0;
        
        this.initializeRoad();
        this.bindEvents();
        this.gameLoop();
        
        document.getElementById('bestScore').textContent = this.bestScore;
    }
    
    initializeRoad() {
        for (let i = 0; i < 15; i++) {
            this.road.markings.push({
                x: this.canvas.width / 2,
                y: i * 60,
                width: 4,
                height: 30
            });
        }
    }
    
    bindEvents() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            
            if (e.code === 'Space') {
                e.preventDefault();
                if (!this.car.jumping) {
                    this.car.jumping = true;
                    this.car.jumpSpeed = -15;
                }
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        
        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        });
    }
    
    update() {
        if (!this.gameRunning) return;
        
        // Mashina harakati
        if (this.keys['ArrowLeft'] && this.car.x > this.canvas.width/2 - this.road.width/2) {
            this.car.x -= 5;
            this.car.rotation = -0.1;
        } else if (this.keys['ArrowRight'] && this.car.x < this.canvas.width/2 + this.road.width/2) {
            this.car.x += 5;
            this.car.rotation = 0.1;
        } else {
            this.car.rotation = 0;
        }
        
        if (this.keys['ArrowUp'] && this.fuel > 0) {
            this.car.speed = Math.min(this.car.speed + this.car.acceleration, this.car.maxSpeed);
            this.fuel -= this.fuelConsumption * 1.5;
        } else if (this.keys['ArrowDown']) {
            this.car.speed = Math.max(this.car.speed - this.car.deceleration * 2, 0);
        } else {
            this.car.speed = Math.max(this.car.speed - this.car.deceleration, 2);
        }
        
        // Sakrash mexanikasi
        if (this.car.jumping) {
            this.car.jumpHeight += this.car.jumpSpeed;
            this.car.jumpSpeed += 0.8; 
            
            if (this.car.jumpHeight >= 0) {
                this.car.jumpHeight = 0;
                this.car.jumping = false;
                this.car.jumpSpeed = 0;
            }
        }
        
        // Yoqilg‘i tugashi
        if (this.fuel <= 0) {
            this.fuel = 0;
            this.car.speed = Math.max(this.car.speed - 0.1, 0);
        }
        
        // Yo‘l tezligi
        this.road.speed = 2 + this.car.speed * 0.5;
        
        // Masofa
        this.distance += this.car.speed * 0.1;
        
        this.updateRoad();
        this.updateObstacles();
        this.updateCoins();
        this.updateParticles();
        this.spawnObjects();
        this.checkCollisions();
        this.updateUI();
    }
    
    updateRoad() {
        for (let marking of this.road.markings) {
            marking.y += this.road.speed;
            
            if (marking.y > this.canvas.height) {
                marking.y = -marking.height;
            }
        }
    }
    
    updateObstacles() {
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obstacle = this.obstacles[i];
            obstacle.y += this.road.speed + obstacle.speed;
            obstacle.rotation += 0.1;
            
            if (obstacle.y > this.canvas.height) {
                this.obstacles.splice(i, 1);
            }
        }
    }
    
    updateCoins() {
        for (let i = this.coins.length - 1; i >= 0; i--) {
            const coin = this.coins[i];
            coin.y += this.road.speed;
            coin.rotation += 0.15;
            coin.bobOffset += 0.2;
            
            if (coin.y > this.canvas.height) {
                this.coins.splice(i, 1);
            }
        }
    }
    
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.life -= 1;
            particle.alpha = particle.life / particle.maxLife;
            
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    spawnObjects() {
        if (Math.random() < 0.003 + this.score * 0.00001) {
            const lanes = [
                this.canvas.width/2 - 80,
                this.canvas.width/2,
                this.canvas.width/2 + 80
            ];
            
            this.obstacles.push({
                x: lanes[Math.floor(Math.random() * 3)],
                y: -50,
                width: 35,
                height: 35,
                speed: Math.random() * 2,
                rotation: 0,
                type: Math.random() > 0.5 ? 'barrel' : 'cone'
            });
        }
        
        if (Math.random() < 0.004) {
            const lanes = [
                this.canvas.width/2 - 80,
                this.canvas.width/2,
                this.canvas.width/2 + 80
            ];
            
            this.coins.push({
                x: lanes[Math.floor(Math.random() * 3)],
                y: -30,
                size: 20,
                rotation: 0,
                bobOffset: 0
            });
        }
        
        if (Math.random() < 0.001) {
            const lanes = [
                this.canvas.width/2 - 80,
                this.canvas.width/2,
                this.canvas.width/2 + 80
            ];
            
            this.coins.push({
                x: lanes[Math.floor(Math.random() * 3)],
                y: -30,
                size: 25,
                rotation: 0,
                bobOffset: 0,
                type: 'fuel'
            });
        }
    }
    
    checkCollisions() {
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obstacle = this.obstacles[i];
            
            if (!this.car.jumping &&
                this.car.x < obstacle.x + obstacle.width &&
                this.car.x + this.car.width > obstacle.x &&
                this.car.y < obstacle.y + obstacle.height &&
                this.car.y + this.car.height > obstacle.y) {
                
                this.gameOver();
                return;
            }
        }
        
        for (let i = this.coins.length - 1; i >= 0; i--) {
            const coin = this.coins[i];
            
            if (this.car.x < coin.x + coin.size &&
                this.car.x + this.car.width > coin.x &&
                this.car.y < coin.y + coin.size &&
                this.car.y + this.car.height > coin.y) {
                
                if (coin.type === 'fuel') {
                    this.fuel = Math.min(this.fuel + 30, 100);
                    this.createParticles(coin.x, coin.y, '#00ff00', 8);
                } else {
                    this.score += 10;
                    this.createParticles(coin.x, coin.y, '#ffd700', 6);
                }
                
                this.coins.splice(i, 1);
            }
        }
    }
    
    createParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
                life: 60,
                maxLife: 60,
                alpha: 1,
                color: color,
                size: Math.random() * 4 + 2
            });
        }
    }
    
    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.drawRoad();
        this.drawParticles();
        this.drawCoins();
        this.drawObstacles();
        this.drawCar();
        
        if (this.car.speed > 8) {
            this.drawSpeedLines();
        }
    }
    
    drawRoad() {
        const roadLeft = this.canvas.width / 2 - this.road.width / 2;
        const roadRight = this.canvas.width / 2 + this.road.width / 2;
        
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(roadLeft, 0, this.road.width, this.canvas.height);
        
        this.ctx.fillStyle = '#fff';
        for (let marking of this.road.markings) {
            this.ctx.fillRect(marking.x - marking.width/2, marking.y, marking.width, marking.height);
        }
        
        this.ctx.fillStyle = '#ffff00';
        this.ctx.fillRect(roadLeft - 5, 0, 5, this.canvas.height);
        this.ctx.fillRect(roadRight, 0, 5, this.canvas.height);
    }
    
    drawCar() {
        this.ctx.save();
        this.ctx.translate(this.car.x + this.car.width/2, this.car.y + this.car.height/2 - this.car.jumpHeight);
        this.ctx.rotate(this.car.rotation);
        
        this.ctx.fillStyle = '#ff4444';
        this.ctx.fillRect(-this.car.width/2, -this.car.height/2, this.car.width, this.car.height);
        
        this.ctx.fillStyle = '#87CEEB';
        this.ctx.fillRect(-this.car.width/2 + 5, -this.car.height/2 + 10, this.car.width - 10, 25);
        
        this.ctx.fillStyle = '#222';
        this.ctx.fillRect(-this.car.width/2 - 3, -this.car.height/2 + 5, 6, 12);
        this.ctx.fillRect(this.car.width/2 - 3, -this.car.height/2 + 5, 6, 12);
        this.ctx.fillRect(-this.car.width/2 - 3, this.car.height/2 - 17, 6, 12);
        this.ctx.fillRect(this.car.width/2 - 3, this.car.height/2 - 17, 6, 12);
        
        if (this.car.jumping) {
            this.ctx.restore();
            this.ctx.save();
            this.ctx.translate(this.car.x + this.car.width/2, this.car.y + this.car.height/2);
            this.ctx.fillStyle = 'rgba(0,0,0,0.3)';
            this.ctx.scale(1, 0.5);
            this.ctx.fillRect(-this.car.width/2, -this.car.height/4, this.car.width, this.car.height/2);
        }
        
        this.ctx.restore();
    }
    
    drawObstacles() {
        for (let obstacle of this.obstacles) {
            this.ctx.save();
            this.ctx.translate(obstacle.x + obstacle.width/2, obstacle.y + obstacle.height/2);
            this.ctx.rotate(obstacle.rotation);
            
            if (obstacle.type === 'barrel') {
                this.ctx.fillStyle = '#8B4513';
                this.ctx.fillRect(-obstacle.width/2, -obstacle.height/2, obstacle.width, obstacle.height);
                
                this.ctx.strokeStyle = '#654321';
                this.ctx.lineWidth = 2;
                for (let i = 0; i < 3; i++) {
                    this.ctx.beginPath();
                    this.ctx.moveTo(-obstacle.width/2, -obstacle.height/2 + i * obstacle.height/3);
                    this.ctx.lineTo(obstacle.width/2, -obstacle.height/2 + i * obstacle.height/3);
                    this.ctx.stroke();
                }
            } else {
                this.ctx.fillStyle = '#FFA500';
                this.ctx.beginPath();
                this.ctx.moveTo(0, -obstacle.height/2);
                this.ctx.lineTo(-obstacle.width/2, obstacle.height/2);
                this.ctx.lineTo(obstacle.width/2, obstacle.height/2);
                this.ctx.closePath();
                this.ctx.fill();
                
                this.ctx.strokeStyle = '#fff';
                this.ctx.lineWidth = 3;
                this.ctx.beginPath();
                this.ctx.arc(0, 0, obstacle.width/4, 0, Math.PI * 2);
                this.ctx.stroke();
            }
            
            this.ctx.restore();
        }
    }
    
    drawCoins() {
        for (let coin of this.coins) {
            this.ctx.save();
            this.ctx.translate(coin.x + coin.size/2, coin.y + coin.size/2 + Math.sin(coin.bobOffset) * 3);
            this.ctx.rotate(coin.rotation);
            
            if (coin.type === 'fuel') {
                this.ctx.fillStyle = '#00ff00';
                this.ctx.fillRect(-coin.size/2, -coin.size/2, coin.size, coin.size);
                
                this.ctx.fillStyle = '#fff';
                this.ctx.font = '12px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.fillText('F', 0, 4);
            } else {
                this.ctx.fillStyle = '#ffd700';
                this.ctx.beginPath();
                this.ctx.arc(0, 0, coin.size/2, 0, Math.PI * 2);
                this.ctx.fill();
                
                this.ctx.strokeStyle = '#ffb347';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
                
                this.ctx.fillStyle = '#ff8c00';
                this.ctx.font = 'bold 12px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.fillText('$', 0, 4);
            }
            
            this.ctx.restore();
        }
    }
    
    drawParticles() {
        for (let particle of this.particles) {
            this.ctx.save();
            this.ctx.globalAlpha = particle.alpha;
            this.ctx.fillStyle = particle.color;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        }
    }
    
    drawSpeedLines() {
        this.ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        this.ctx.lineWidth = 2;
        
        for (let i = 0; i < 10; i++) {
            const x = Math.random() * this.canvas.width;
            const y = Math.random() * this.canvas.height;
            const length = this.car.speed * 5;
            
            this.ctx.beginPath();
            this.ctx.moveTo(x, y);
            this.ctx.lineTo(x, y + length);
            this.ctx.stroke();
        }
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('distance').textContent = Math.floor(this.distance);
        document.getElementById('speedValue').textContent = Math.floor(this.car.speed * 10);
        document.getElementById('fuelBar').style.width = this.fuel + '%';
        
        const fuelBar = document.getElementById('fuelBar');
        if (this.fuel < 20) {
            fuelBar.style.background = '#ff6b6b';
        } else if (this.fuel < 50) {
            fuelBar.style.background = 'linear-gradient(90deg, #ff6b6b, #ffeb3b)';
        } else {
            fuelBar.style.background = 'linear-gradient(90deg, #ff6b6b, #ffeb3b, #4caf50)';
        }
    }
    
    gameOver() {
        this.gameRunning = false;
        
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            localStorage.setItem('bestCarScore', this.bestScore);
        }
        
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalDistance').textContent = Math.floor(this.distance);
        document.getElementById('gameOver').style.display = 'block';
    }
    
    gameLoop() {
        this.update();
        this.draw();
        
        if (this.gameRunning) {
            requestAnimationFrame(() => this.gameLoop());
        }
    }
}

let game;

function startGame() {
    game = new CarGame();
}

function restartGame() {
    document.getElementById('gameOver').style.display = 'none';
    startGame();
}

startGame();
