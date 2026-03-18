class AlgorithmGame3D {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.objects = [];
        this.algorithmObjects = [];
        this.particles = [];
        this.score = 0;
        this.level = 1;
        this.timer = 60;
        this.timerInterval = null;
        this.currentCategory = null;
        this.currentQuestion = null;
        this.questionsAnswered = 0;
        this.correctAnswers = 0;
        this.isGameRunning = false;
        this.isPaused = false;
        this.mouse = new THREE.Vector2();
        this.raycaster = new THREE.Raycaster();
        this.answerBoxes = [];
        this.questionText = null;
        this.isAnimating = false;
        this.audioManager = new AudioManager();
        this.achievementManager = new AchievementManager();
        this.highScore = this.loadHighScore();
        this.difficulty = 'normal';
        this.visualizationType = 'bars';
        this.hoveredObject = null;
        
        // 连击系统
        this.combo = 0;
        this.maxCombo = 0;
        this.comboMultiplier = 1;
        this.sessionStartTime = 0;
        this.sessionStats = {
            answered: 0,
            correct: 0,
            score: 0,
            maxCombo: 0,
            combo: 0,
            playTime: 0,
            category: null
        };
        
        // 特效
        this.floatingTexts = [];
        this.achievementNotifications = [];
        
        this.init();
        this.setupEventListeners();
        this.animate();
        this.hideLoading();
    }

    init() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x000511);
        this.scene.fog = new THREE.Fog(0x000511, 20, 100);

        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(0, 20, 40);
        this.camera.lookAt(0, 0, 0);

        this.renderer = new THREE.WebGLRenderer({
            canvas: document.getElementById('game-canvas'),
            antialias: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;

        this.addLights();
        this.createStarField();
        this.createPlatform();
        this.createCategoryButtons();
        this.createUIControls();
        this.createComboDisplay();
        this.createAchievementButton();
    }

    addLights() {
        const ambientLight = new THREE.AmbientLight(0x404060, 0.6);
        this.scene.add(ambientLight);

        const mainLight = new THREE.DirectionalLight(0xffffff, 0.8);
        mainLight.position.set(20, 30, 20);
        mainLight.castShadow = true;
        this.scene.add(mainLight);

        const pointLight1 = new THREE.PointLight(0x00d4ff, 1.5, 100);
        pointLight1.position.set(-15, 10, 15);
        this.scene.add(pointLight1);

        const pointLight2 = new THREE.PointLight(0x7b2cbf, 1.5, 100);
        pointLight2.position.set(15, 10, -15);
        this.scene.add(pointLight2);

        this.lights = { ambientLight, mainLight, pointLight1, pointLight2 };
    }

    createStarField() {
        const geometry = new THREE.BufferGeometry();
        const vertices = [];
        const colors = [];

        for (let i = 0; i < 2000; i++) {
            vertices.push(
                (Math.random() - 0.5) * 400,
                (Math.random() - 0.5) * 400,
                (Math.random() - 0.5) * 400
            );
            const color = new THREE.Color();
            color.setHSL(Math.random() * 0.3 + 0.5, 0.9, 0.7);
            colors.push(color.r, color.g, color.b);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 1.2,
            vertexColors: true,
            transparent: true,
            opacity: 1
        });

        this.stars = new THREE.Points(geometry, material);
        this.scene.add(this.stars);
    }

    createPlatform() {
        const platformGeometry = new THREE.CylinderGeometry(25, 28, 2, 32);
        const platformMaterial = new THREE.MeshPhongMaterial({
            color: 0x1a1a3e,
            transparent: true,
            opacity: 0.8,
            shininess: 100
        });
        this.platform = new THREE.Mesh(platformGeometry, platformMaterial);
        this.platform.position.y = -5;
        this.platform.receiveShadow = true;
        this.scene.add(this.platform);

        const ringGeometry = new THREE.TorusGeometry(26, 0.3, 8, 64);
        const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x00d4ff });
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -4;
        this.scene.add(ring);

        const gridHelper = new THREE.GridHelper(50, 25, 0x00d4ff, 0x1a1a3e);
        gridHelper.position.y = -3.9;
        gridHelper.material.opacity = 0.3;
        gridHelper.material.transparent = true;
        this.scene.add(gridHelper);
    }

    createCategoryButtons() {
        const categories = [
            { name: 'sorts', label: '排序算法', color: 0x00d4ff, icon: '📊' },
            { name: 'search', label: '搜索算法', color: 0x7b2cbf, icon: '🔍' },
            { name: 'graphs', label: '图算法', color: 0x1dd1a1, icon: '🕸️' },
            { name: 'trees', label: '树算法', color: 0xfeca57, icon: '🌳' },
            { name: 'dp', label: '动态规划', color: 0xff6b6b, icon: '📈' },
            { name: 'backtracking', label: '回溯算法', color: 0xff9ff3, icon: '🔙' },
            { name: 'bitmanipulation', label: '位运算', color: 0x54a0ff, icon: '⚡' },
            { name: 'strings', label: '字符串', color: 0x5f27cd, icon: '📝' }
        ];

        const radius = 15;
        categories.forEach((cat, index) => {
            const angle = (index / categories.length) * Math.PI * 2 - Math.PI / 2;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;

            const group = new THREE.Group();
            group.position.set(x, 0, z);
            group.userData = { category: cat.name, label: cat.label, isButton: true, color: cat.color };

            const boxGeometry = new THREE.BoxGeometry(5, 2, 5);
            const boxMaterial = new THREE.MeshPhongMaterial({
                color: cat.color,
                transparent: true,
                opacity: 0.9,
                emissive: cat.color,
                emissiveIntensity: 0.3
            });
            const box = new THREE.Mesh(boxGeometry, boxMaterial);
            box.castShadow = true;
            box.userData = { category: cat.name, isButton: true, parentGroup: group };
            group.add(box);

            const edges = new THREE.EdgesGeometry(boxGeometry);
            const lineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff });
            const wireframe = new THREE.LineSegments(edges, lineMaterial);
            group.add(wireframe);

            const labelSprite = this.createTextSprite(cat.label, 512, 128, 64, 2);
            labelSprite.position.y = 3;
            group.add(labelSprite);

            group.userData.originalY = 0;
            group.userData.floatOffset = Math.random() * Math.PI * 2;

            this.scene.add(group);
            this.objects.push(group);
        });
    }

    createComboDisplay() {
        const comboDiv = document.createElement('div');
        comboDiv.id = 'combo-display';
        comboDiv.className = 'hidden';
        comboDiv.innerHTML = `
            <div class="combo-count">🔥 <span id="combo-number">0</span></div>
            <div class="combo-text">连击!</div>
            <div class="combo-multiplier">x<span id="combo-multiplier">1</span></div>
        `;
        document.getElementById('game-container').appendChild(comboDiv);
    }

    createAchievementButton() {
        const btn = document.createElement('button');
        btn.id = 'achievement-btn';
        btn.className = 'control-btn';
        btn.innerHTML = '🏆';
        btn.title = '成就';
        btn.addEventListener('click', () => this.showAchievements());
        document.getElementById('game-controls').appendChild(btn);
    }

    createUIControls() {
        const controlsDiv = document.createElement('div');
        controlsDiv.id = 'game-controls';
        controlsDiv.innerHTML = `
            <button id="sound-toggle" class="control-btn">🔊</button>
            <button id="pause-btn" class="control-btn hidden">⏸️</button>
            <button id="difficulty-btn" class="control-btn">⚙️</button>
            <button id="stats-btn" class="control-btn">📊</button>
        `;
        document.getElementById('game-container').appendChild(controlsDiv);

        document.getElementById('sound-toggle').addEventListener('click', () => {
            const enabled = this.audioManager.toggle();
            document.getElementById('sound-toggle').textContent = enabled ? '🔊' : '🔇';
        });

        document.getElementById('pause-btn').addEventListener('click', () => {
            this.togglePause();
        });

        document.getElementById('difficulty-btn').addEventListener('click', () => {
            this.showDifficultySelector();
        });

        document.getElementById('stats-btn').addEventListener('click', () => {
            this.showStatsPanel();
        });

        this.createExplanationPanel();
        this.createHighScoreDisplay();
    }

    createExplanationPanel() {
        const panel = document.createElement('div');
        panel.id = 'explanation-panel';
        panel.className = 'hidden';
        panel.innerHTML = `
            <div class="explanation-content">
                <h3>答案解析</h3>
                <p id="explanation-text"></p>
                <button id="continue-btn">继续</button>
            </div>
        `;
        document.getElementById('game-container').appendChild(panel);

        document.getElementById('continue-btn').addEventListener('click', () => {
            this.hideExplanation();
        });
    }

    createHighScoreDisplay() {
        const display = document.createElement('div');
        display.id = 'high-score-display';
        display.innerHTML = `🏆 最高分: <span>${this.highScore}</span>`;
        document.getElementById('game-container').appendChild(display);
    }

    showAchievements() {
        if (this.isGameRunning && !this.isPaused) {
            this.togglePause();
        }

        const panel = document.createElement('div');
        panel.id = 'achievements-panel';
        
        const stats = this.achievementManager.getStats();
        const unlocked = this.achievementManager.getUnlockedAchievements();
        
        let achievementsHTML = '';
        for (const [key, achievement] of Object.entries(ACHIEVEMENTS)) {
            const isUnlocked = this.achievementManager.achievements[key]?.unlocked;
            const progress = this.achievementManager.getAchievementProgress(key);
            
            achievementsHTML += `
                <div class="achievement-item ${isUnlocked ? 'unlocked' : 'locked'}">
                    <div class="achievement-icon">${achievement.icon}</div>
                    <div class="achievement-info">
                        <div class="achievement-name">${achievement.name}</div>
                        <div class="achievement-desc">${achievement.description}</div>
                        ${!isUnlocked ? `<div class="achievement-progress"><div class="progress-bar" style="width: ${progress.progress}%"></div></div>` : ''}
                    </div>
                    ${isUnlocked ? '<div class="achievement-badge">✓</div>' : ''}
                </div>
            `;
        }
        
        panel.innerHTML = `
            <div class="achievements-content">
                <div class="achievements-header">
                    <h2>🏆 成就系统</h2>
                    <div class="achievements-stats">
                        <span>已解锁: ${stats.unlockedCount}/${stats.totalAchievements}</span>
                        <span>总正确: ${stats.totalCorrect}题</span>
                        <span>准确率: ${stats.accuracy}%</span>
                    </div>
                </div>
                <div class="achievements-list">
                    ${achievementsHTML}
                </div>
                <button id="close-achievements">关闭</button>
            </div>
        `;
        
        document.getElementById('game-container').appendChild(panel);
        
        document.getElementById('close-achievements').addEventListener('click', () => {
            panel.remove();
            if (this.isPaused && this.isGameRunning) {
                this.togglePause();
            }
        });
    }

    showStatsPanel() {
        if (this.isGameRunning && !this.isPaused) {
            this.togglePause();
        }

        const stats = this.achievementManager.getStats();
        const hours = Math.floor(stats.totalPlayTime / 3600);
        const minutes = Math.floor((stats.totalPlayTime % 3600) / 60);
        
        const panel = document.createElement('div');
        panel.id = 'stats-panel';
        panel.innerHTML = `
            <div class="stats-content">
                <h2>📊 游戏统计</h2>
                <div class="stats-grid">
                    <div class="stat-item">
                        <div class="stat-value">${stats.totalAnswered}</div>
                        <div class="stat-label">总答题数</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${stats.totalCorrect}</div>
                        <div class="stat-label">正确答题</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${stats.accuracy}%</div>
                        <div class="stat-label">正确率</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${stats.maxCombo}</div>
                        <div class="stat-label">最高连击</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${hours}h ${minutes}m</div>
                        <div class="stat-label">游戏时长</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${stats.gamesPlayed}</div>
                        <div class="stat-label">游戏次数</div>
                    </div>
                </div>
                <div class="category-stats">
                    <h3>分类统计</h3>
                    <div class="category-list">
                        ${Object.entries(stats.categoryCorrect).map(([cat, count]) => `
                            <div class="category-item">
                                <span class="category-name">${this.getCategoryName(cat)}</span>
                                <span class="category-count">${count}题</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <button id="close-stats">关闭</button>
            </div>
        `;
        
        document.getElementById('game-container').appendChild(panel);
        
        document.getElementById('close-stats').addEventListener('click', () => {
            panel.remove();
            if (this.isPaused && this.isGameRunning) {
                this.togglePause();
            }
        });
    }

    getCategoryName(cat) {
        const names = {
            sorts: '排序算法',
            search: '搜索算法',
            graphs: '图算法',
            trees: '树算法',
            dp: '动态规划',
            backtracking: '回溯算法',
            bitmanipulation: '位运算',
            strings: '字符串'
        };
        return names[cat] || cat;
    }

    showExplanation(isCorrect) {
        const panel = document.getElementById('explanation-panel');
        const text = document.getElementById('explanation-text');
        
        if (this.currentQuestion && this.currentQuestion.explanation) {
            let comboText = '';
            if (isCorrect && this.combo > 1) {
                comboText = `<div class="combo-bonus">+${this.comboMultiplier}x 连击加成!</div>`;
            }
            
            text.innerHTML = `
                <span class="answer-result ${isCorrect ? 'correct' : 'wrong'}">
                    ${isCorrect ? '✓ 回答正确!' : '✗ 回答错误!'}
                </span>
                ${comboText}
                <br><br>
                <strong>正确答案:</strong> ${this.currentQuestion.options[this.currentQuestion.correct]}<br><br>
                <strong>解析:</strong> ${this.currentQuestion.explanation}
            `;
            panel.classList.remove('hidden');
        }
    }

    hideExplanation() {
        document.getElementById('explanation-panel').classList.add('hidden');
        if (this.isGameRunning) {
            this.loadNextQuestion();
        }
    }

    showDifficultySelector() {
        if (this.isGameRunning) return;
        
        const selector = document.createElement('div');
        selector.id = 'difficulty-selector';
        selector.innerHTML = `
            <div class="difficulty-content">
                <h3>选择难度</h3>
                <button class="difficulty-option ${this.difficulty === 'easy' ? 'selected' : ''}" data-diff="easy">
                    <span class="diff-icon">🌱</span>
                    <span class="diff-name">简单</span>
                    <span class="diff-desc">90秒，题目较简单</span>
                </button>
                <button class="difficulty-option ${this.difficulty === 'normal' ? 'selected' : ''}" data-diff="normal">
                    <span class="diff-icon">⚡</span>
                    <span class="diff-name">普通</span>
                    <span class="diff-desc">60秒，标准难度</span>
                </button>
                <button class="difficulty-option ${this.difficulty === 'hard' ? 'selected' : ''}" data-diff="hard">
                    <span class="diff-icon">🔥</span>
                    <span class="diff-name">困难</span>
                    <span class="diff-desc">45秒，高难度题目</span>
                </button>
                <button id="close-difficulty">关闭</button>
            </div>
        `;
        document.getElementById('game-container').appendChild(selector);

        selector.querySelectorAll('.difficulty-option').forEach(btn => {
            btn.addEventListener('click', () => {
                this.difficulty = btn.dataset.diff;
                selector.querySelectorAll('.difficulty-option').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
            });
        });

        document.getElementById('close-difficulty').addEventListener('click', () => {
            selector.remove();
        });
    }

    getDifficultySettings() {
        switch (this.difficulty) {
            case 'easy': return { time: 90, scoreMultiplier: 1 };
            case 'hard': return { time: 45, scoreMultiplier: 2 };
            default: return { time: 60, scoreMultiplier: 1 };
        }
    }

    createTextSprite(text, width = 512, height = 128, fontSize = 48, scale = 1) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = 'rgba(0,0,0,0)';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${fontSize}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // 添加文字阴影效果增强可读性
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        
        ctx.fillText(text, width / 2, height / 2);

        const texture = new THREE.CanvasTexture(canvas);
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
        const sprite = new THREE.Sprite(material);
        sprite.scale.set(width / 50 * scale, height / 50 * scale, 1);
        return sprite;
    }

    startGame(category) {
        this.currentCategory = category;
        this.isGameRunning = true;
        this.isPaused = false;
        
        const settings = this.getDifficultySettings();
        this.timer = settings.time;
        
        this.questionsAnswered = 0;
        this.correctAnswers = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.comboMultiplier = 1;
        this.sessionStartTime = Date.now();
        
        this.sessionStats = {
            answered: 0,
            correct: 0,
            score: 0,
            maxCombo: 0,
            combo: 0,
            playTime: 0,
            category: category
        };

        this.clearCategoryButtons();
        this.loadNextQuestion();
        this.startTimer();
        this.updateUI();
        this.updateComboDisplay();
        
        document.getElementById('pause-btn').classList.remove('hidden');
        document.getElementById('combo-display').classList.remove('hidden');
        document.getElementById('controls-hint').classList.add('hidden');
    }

    updateCombo() {
        const comboDisplay = document.getElementById('combo-display');
        const comboNumber = document.getElementById('combo-number');
        const comboMultiplier = document.getElementById('combo-multiplier');
        
        comboNumber.textContent = this.combo;
        comboMultiplier.textContent = this.comboMultiplier;
        
        if (this.combo > 1) {
            comboDisplay.classList.add('active');
            comboDisplay.classList.remove('hidden');
            
            // 添加动画效果
            comboDisplay.style.animation = 'none';
            setTimeout(() => {
                comboDisplay.style.animation = 'comboPulse 0.5s ease';
            }, 10);
        } else {
            comboDisplay.classList.remove('active');
        }
    }

    updateComboDisplay() {
        this.updateCombo();
    }

    resetCombo() {
        this.combo = 0;
        this.comboMultiplier = 1;
        this.updateComboDisplay();
    }

    addCombo() {
        this.combo++;
        if (this.combo > this.maxCombo) {
            this.maxCombo = this.combo;
        }
        
        // 连击倍数计算
        this.comboMultiplier = 1 + Math.floor(this.combo / 5) * 0.5;
        
        this.updateComboDisplay();
        
        // 显示浮动文字
        if (this.combo > 1) {
            this.showFloatingText(`+${this.combo} 连击!`, 0x00d4ff);
        }
        
        // 特殊连击音效
        if (this.combo === 5 || this.combo === 10 || this.combo === 20) {
            this.audioManager.playLevelUp();
        }
    }

    showFloatingText(text, color = 0xffffff) {
        const sprite = this.createTextSprite(text, 512, 128, 56, 1.5);
        sprite.position.set(0, 10, 0);
        sprite.userData = {
            velocity: new THREE.Vector3(0, 0.1, 0),
            life: 1.0,
            isFloatingText: true
        };
        this.scene.add(sprite);
        this.floatingTexts.push(sprite);
    }

    showAchievementNotification(achievement) {
        const notification = document.createElement('div');
        notification.className = 'achievement-notification';
        notification.innerHTML = `
            <div class="achievement-unlock">
                <div class="achievement-unlock-icon">${achievement.icon}</div>
                <div class="achievement-unlock-info">
                    <div class="achievement-unlock-title">解锁成就!</div>
                    <div class="achievement-unlock-name">${achievement.name}</div>
                </div>
            </div>
        `;
        document.getElementById('game-container').appendChild(notification);
        
        // 播放解锁音效
        this.audioManager.playLevelUp();
        
        // 3D特效
        this.createAchievementEffect();
        
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 500);
        }, 4000);
    }

    createAchievementEffect() {
        // 创建成就解锁的粒子特效
        for (let i = 0; i < 30; i++) {
            const geometry = new THREE.SphereGeometry(0.3, 8, 8);
            const material = new THREE.MeshBasicMaterial({
                color: new THREE.Color().setHSL(0.15, 1, 0.5),
                transparent: true,
                opacity: 1
            });
            const particle = new THREE.Mesh(geometry, material);
            
            const angle = (i / 30) * Math.PI * 2;
            const radius = 5;
            particle.position.set(
                Math.cos(angle) * radius,
                5,
                Math.sin(angle) * radius
            );
            
            particle.userData = {
                velocity: new THREE.Vector3(
                    Math.cos(angle) * 0.2,
                    Math.random() * 0.3 + 0.2,
                    Math.sin(angle) * 0.2
                ),
                life: 1.5
            };
            
            this.scene.add(particle);
            this.particles.push(particle);
        }
    }

    togglePause() {
        if (!this.isGameRunning) return;
        
        this.isPaused = !this.isPaused;
        const pauseBtn = document.getElementById('pause-btn');
        
        if (this.isPaused) {
            clearInterval(this.timerInterval);
            pauseBtn.textContent = '▶️';
            this.showPauseMenu();
        } else {
            this.startTimer();
            pauseBtn.textContent = '⏸️';
            this.hidePauseMenu();
        }
    }

    showPauseMenu() {
        const menu = document.createElement('div');
        menu.id = 'pause-menu';
        menu.innerHTML = `
            <div class="pause-content">
                <h2>游戏暂停</h2>
                <div class="pause-stats">
                    <div>当前得分: ${this.score}</div>
                    <div>当前连击: ${this.combo}</div>
                    <div>正确率: ${this.questionsAnswered > 0 ? Math.round((this.correctAnswers / this.questionsAnswered) * 100) : 0}%</div>
                </div>
                <button id="resume-btn">继续游戏</button>
                <button id="restart-btn">重新开始</button>
                <button id="quit-btn">退出到主菜单</button>
            </div>
        `;
        document.getElementById('game-container').appendChild(menu);

        document.getElementById('resume-btn').addEventListener('click', () => this.togglePause());
        document.getElementById('restart-btn').addEventListener('click', () => {
            menu.remove();
            this.restartGame();
        });
        document.getElementById('quit-btn').addEventListener('click', () => {
            menu.remove();
            this.quitToMainMenu();
        });
    }

    hidePauseMenu() {
        const menu = document.getElementById('pause-menu');
        if (menu) menu.remove();
    }

    quitToMainMenu() {
        this.saveSessionStats();
        this.isGameRunning = false;
        this.isPaused = false;
        clearInterval(this.timerInterval);
        
        this.clearAlgorithmObjects();
        this.createCategoryButtons();
        this.updateUI();
        
        document.getElementById('pause-btn').classList.add('hidden');
        document.getElementById('combo-display').classList.add('hidden');
        document.getElementById('controls-hint').classList.remove('hidden');
        this.hidePauseMenu();
    }

    saveSessionStats() {
        const playTime = Math.floor((Date.now() - this.sessionStartTime) / 1000);
        this.sessionStats.playTime = playTime;
        this.sessionStats.answered = this.questionsAnswered;
        this.sessionStats.correct = this.correctAnswers;
        this.sessionStats.score = this.score;
        this.sessionStats.maxCombo = this.maxCombo;
        this.sessionStats.combo = this.combo;
        
        const newAchievements = this.achievementManager.updateStats(this.sessionStats, this.difficulty);
        
        // 显示新解锁的成就
        newAchievements.forEach((achievement, index) => {
            setTimeout(() => {
                this.showAchievementNotification(achievement);
            }, index * 500);
        });
    }

    clearCategoryButtons() {
        this.objects.forEach(obj => this.scene.remove(obj));
        this.objects = [];
    }

    clearAlgorithmObjects() {
        this.algorithmObjects.forEach(obj => this.scene.remove(obj));
        this.algorithmObjects = [];
        this.answerBoxes = [];
        if (this.questionText) {
            this.scene.remove(this.questionText);
            this.questionText = null;
        }
        
        // 清除浮动文字
        this.floatingTexts.forEach(text => this.scene.remove(text));
        this.floatingTexts = [];
    }

    loadNextQuestion() {
        this.clearAlgorithmObjects();
        this.isAnimating = false;

        const questions = AlgorithmQuestions[this.currentCategory];
        if (!questions || questions.length === 0) return;
        
        let availableQuestions = questions;
        if (this.difficulty === 'easy') {
            availableQuestions = questions.filter((q, i) => i % 2 === 0);
        } else if (this.difficulty === 'hard') {
            availableQuestions = questions.filter((q, i) => i % 2 === 1);
        }
        
        if (availableQuestions.length === 0) availableQuestions = questions;
        
        this.currentQuestion = availableQuestions[Math.floor(Math.random() * availableQuestions.length)];

        this.questionText = this.createTextSprite(this.currentQuestion.question, 2048, 256, 56, 1.5);
        this.questionText.position.set(0, 14, 0);
        this.scene.add(this.questionText);

        if (this.currentQuestion.title) {
            const titleText = this.createTextSprite(this.currentQuestion.title, 1024, 128, 48, 1.2);
            titleText.position.set(0, 18, 0);
            this.scene.add(titleText);
            this.algorithmObjects.push(titleText);
        }

        this.create3DVisualization();
        this.create3DAnswerOptions();
    }

    create3DVisualization() {
        const vizType = this.currentQuestion.visualization || 'bars';
        
        switch (vizType) {
            case 'bubbleSort':
            case 'quickSort':
            case 'mergeSort':
            case 'insertionSort':
            case 'selectionSort':
                this.createSortingVisualization(vizType);
                break;
            case 'binarySearch':
            case 'linearSearch':
                this.createSearchVisualization(vizType);
                break;
            case 'dfs':
            case 'bfs':
            case 'dijkstra':
            case 'kruskal':
                this.createGraphVisualization(vizType);
                break;
            case 'bstSearch':
            case 'avlTree':
            case 'maxHeap':
                this.createTreeVisualization(vizType);
                break;
            case 'fibonacci':
            case 'knapsack':
                this.createDPVisualization(vizType);
                break;
            case 'nQueens':
                this.createChessVisualization();
                break;
            case 'powerOfTwo':
            case 'xorOperation':
                this.createBitVisualization(vizType);
                break;
            default:
                this.createDefaultVisualization();
        }
    }

    createSortingVisualization(type) {
        const vizGroup = new THREE.Group();
        vizGroup.position.set(0, 5, 0);

        const arr = type === 'quickSort' ? [10, 7, 8, 9, 1, 5] : 
                    type === 'mergeSort' ? [38, 27, 43, 3, 9, 82, 10] :
                    type === 'insertionSort' ? [12, 11, 13, 5, 6] :
                    type === 'selectionSort' ? [64, 25, 12, 22, 11] :
                    [64, 34, 25, 12, 22, 11, 90];
        
        const maxVal = Math.max(...arr);
        const barWidth = 1.5;
        const spacing = 0.5;
        const startX = -((arr.length - 1) * (barWidth + spacing)) / 2;

        arr.forEach((val, i) => {
            const height = (val / maxVal) * 8;
            const geometry = new THREE.BoxGeometry(barWidth, height, barWidth);
            
            let color = 0x00d4ff;
            if (type === 'bubbleSort' && i < 2) color = 0xfeca57;
            else if (type === 'quickSort' && i === 3) color = 0xff6b6b;
            else if (type === 'selectionSort' && i === arr.length - 1) color = 0x1dd1a1;
            
            const material = new THREE.MeshPhongMaterial({
                color: color,
                emissive: color,
                emissiveIntensity: 0.3,
                transparent: true,
                opacity: 0.9
            });
            const bar = new THREE.Mesh(geometry, material);
            bar.position.set(startX + i * (barWidth + spacing), height / 2, 0);
            bar.castShadow = true;
            bar.userData = { value: val, index: i, originalHeight: height };
            vizGroup.add(bar);

            const label = this.createTextSprite(val.toString(), 128, 64, 32, 0.8);
            label.position.set(startX + i * (barWidth + spacing), height + 1.5, 0);
            vizGroup.add(label);
        });

        this.scene.add(vizGroup);
        this.algorithmObjects.push(vizGroup);
        
        this.animateSortingBars(vizGroup);
    }

    createSearchVisualization(type) {
        const vizGroup = new THREE.Group();
        vizGroup.position.set(0, 5, 0);

        const arr = type === 'binarySearch' ? 
            [2, 5, 8, 12, 16, 23, 38, 56, 72, 91] :
            [64, 34, 25, 12, 22, 11, 90];
        
        const target = type === 'binarySearch' ? 23 : 22;
        const barWidth = 1.2;
        const spacing = 0.3;
        const startX = -((arr.length - 1) * (barWidth + spacing)) / 2;

        arr.forEach((val, i) => {
            const geometry = new THREE.BoxGeometry(barWidth, 4, barWidth);
            
            let color = 0x00d4ff;
            if (val === target) color = 0x1dd1a1;
            else if (type === 'linearSearch' && i < 4) color = 0xfeca57;
            else if (type === 'binarySearch' && i === 5) color = 0xff6b6b;
            
            const material = new THREE.MeshPhongMaterial({
                color: color,
                emissive: color,
                emissiveIntensity: 0.3
            });
            const bar = new THREE.Mesh(geometry, material);
            bar.position.set(startX + i * (barWidth + spacing), 2, 0);
            vizGroup.add(bar);

            const label = this.createTextSprite(val.toString(), 128, 64, 28, 0.8);
            label.position.set(startX + i * (barWidth + spacing), 5.5, 0);
            vizGroup.add(label);
        });

        const targetLabel = this.createTextSprite(`目标: ${target}`, 512, 128, 48, 1);
        targetLabel.position.set(0, 9, 0);
        vizGroup.add(targetLabel);

        this.scene.add(vizGroup);
        this.algorithmObjects.push(vizGroup);
    }

    createGraphVisualization(type) {
        const vizGroup = new THREE.Group();
        vizGroup.position.set(0, 6, 0);

        const nodePositions = [
            new THREE.Vector3(0, 4, 0),
            new THREE.Vector3(-4, 0, 2),
            new THREE.Vector3(4, 0, 2),
            new THREE.Vector3(-2, -3, -1),
            new THREE.Vector3(2, -3, -1),
            new THREE.Vector3(0, -1, -3)
        ];

        const edges = [
            [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [1, 2]
        ];

        edges.forEach(([a, b]) => {
            const points = [nodePositions[a], nodePositions[b]];
            const geometry = new THREE.BufferGeometry().setFromPoints(points);
            const material = new THREE.LineBasicMaterial({ 
                color: 0x00d4ff, 
                transparent: true, 
                opacity: 0.5 
            });
            const line = new THREE.Line(geometry, material);
            vizGroup.add(line);
        });

        nodePositions.forEach((pos, i) => {
            const geometry = new THREE.SphereGeometry(0.8, 16, 16);
            
            let color = 0x00d4ff;
            if (type === 'dfs' && (i === 0 || i === 1)) color = 0xfeca57;
            else if (type === 'bfs' && i < 3) color = 0xfeca57;
            else if (type === 'dijkstra' && i === 0) color = 0x1dd1a1;
            
            const material = new THREE.MeshPhongMaterial({
                color: color,
                emissive: color,
                emissiveIntensity: 0.4
            });
            const node = new THREE.Mesh(geometry, material);
            node.position.copy(pos);
            vizGroup.add(node);

            const label = this.createTextSprite(String.fromCharCode(65 + i), 128, 128, 40, 0.8);
            label.position.copy(pos);
            label.position.y += 2;
            vizGroup.add(label);
        });

        this.scene.add(vizGroup);
        this.algorithmObjects.push(vizGroup);
    }

    createTreeVisualization(type) {
        const vizGroup = new THREE.Group();
        vizGroup.position.set(0, 4, 0);

        const levels = [
            [{ x: 0, y: 6, val: type === 'maxHeap' ? '9' : '8' }],
            [{ x: -4, y: 2, val: type === 'maxHeap' ? '7' : '3' }, { x: 4, y: 2, val: type === 'maxHeap' ? '8' : '10' }],
            [{ x: -6, y: -2, val: '5' }, { x: -2, y: -2, val: '6' }, { x: 2, y: -2, val: type === 'maxHeap' ? '6' : '10' }, { x: 6, y: -2, val: '14' }]
        ];

        levels.forEach((level, levelIdx) => {
            level.forEach((node, nodeIdx) => {
                if (levelIdx > 0) {
                    const parentIdx = Math.floor(nodeIdx / 2);
                    const parent = levels[levelIdx - 1][parentIdx];
                    
                    const points = [
                        new THREE.Vector3(parent.x, parent.y, 0),
                        new THREE.Vector3(node.x, node.y, 0)
                    ];
                    const geometry = new THREE.BufferGeometry().setFromPoints(points);
                    const material = new THREE.LineBasicMaterial({ color: 0x00d4ff });
                    const line = new THREE.Line(geometry, material);
                    vizGroup.add(line);
                }

                const geometry = new THREE.SphereGeometry(0.9, 16, 16);
                
                let color = 0x00d4ff;
                if (type === 'bstSearch' && (node.val === '3' || node.val === '8')) color = 0xfeca57;
                else if (type === 'maxHeap' && node.val === '9') color = 0xfeca57;
                
                const material = new THREE.MeshPhongMaterial({
                    color: color,
                    emissive: color,
                    emissiveIntensity: 0.3
                });
                const sphere = new THREE.Mesh(geometry, material);
                sphere.position.set(node.x, node.y, 0);
                vizGroup.add(sphere);

                const label = this.createTextSprite(node.val, 128, 128, 36, 0.8);
                label.position.set(node.x, node.y, 0.8);
                vizGroup.add(label);
            });
        });

        this.scene.add(vizGroup);
        this.algorithmObjects.push(vizGroup);
    }

    createDPVisualization(type) {
        const vizGroup = new THREE.Group();
        vizGroup.position.set(0, 5, 0);

        if (type === 'fibonacci') {
            const fib = [0, 1, 1, 2, 3, 5, 8];
            const barWidth = 1.5;
            const spacing = 0.5;
            const startX = -((fib.length - 1) * (barWidth + spacing)) / 2;

            fib.forEach((val, i) => {
                const height = val * 0.8 + 1;
                const geometry = new THREE.BoxGeometry(barWidth, height, barWidth);
                const material = new THREE.MeshPhongMaterial({
                    color: i >= 5 ? 0x1dd1a1 : 0x00d4ff,
                    emissive: i >= 5 ? 0x1dd1a1 : 0x00d4ff,
                    emissiveIntensity: 0.3
                });
                const bar = new THREE.Mesh(geometry, material);
                bar.position.set(startX + i * (barWidth + spacing), height / 2, 0);
                vizGroup.add(bar);

                const label = this.createTextSprite(`F${i}=${val}`, 200, 100, 32, 0.8);
                label.position.set(startX + i * (barWidth + spacing), height + 1.5, 0);
                vizGroup.add(label);
            });

            const formula = this.createTextSprite('F(n) = F(n-1) + F(n-2)', 1024, 128, 48, 1);
            formula.position.set(0, 9, 0);
            vizGroup.add(formula);
        } else if (type === 'knapsack') {
            for (let i = 0; i < 4; i++) {
                for (let j = 0; j < 5; j++) {
                    const geometry = new THREE.BoxGeometry(1.2, 1.2, 0.5);
                    const material = new THREE.MeshPhongMaterial({
                        color: (i + j) % 2 === 0 ? 0x00d4ff : 0x7b2cbf,
                        transparent: true,
                        opacity: 0.7
                    });
                    const cell = new THREE.Mesh(geometry, material);
                    cell.position.set((j - 2) * 1.5, (2 - i) * 1.5, 0);
                    vizGroup.add(cell);
                }
            }

            const label = this.createTextSprite('DP Table', 512, 128, 48, 1);
            label.position.set(0, 7, 0);
            vizGroup.add(label);
        }

        this.scene.add(vizGroup);
        this.algorithmObjects.push(vizGroup);
    }

    createChessVisualization() {
        const vizGroup = new THREE.Group();
        vizGroup.position.set(0, 4, 0);

        const boardSize = 4;
        const cellSize = 1.2;
        const startX = -(boardSize - 1) * cellSize / 2;
        const startZ = -(boardSize - 1) * cellSize / 2;

        const queens = [[0, 2], [1, 0], [2, 3], [3, 1]];

        for (let row = 0; row < boardSize; row++) {
            for (let col = 0; col < boardSize; col++) {
                const geometry = new THREE.BoxGeometry(cellSize * 0.9, 0.2, cellSize * 0.9);
                const hasQueen = queens.some(q => q[0] === row && q[1] === col);
                const material = new THREE.MeshPhongMaterial({
                    color: hasQueen ? 0xfeca57 : ((row + col) % 2 === 0 ? 0xffffff : 0x333333),
                    emissive: hasQueen ? 0xfeca57 : 0x000000,
                    emissiveIntensity: hasQueen ? 0.3 : 0
                });
                const cell = new THREE.Mesh(geometry, material);
                cell.position.set(startX + col * cellSize, 0, startZ + row * cellSize);
                vizGroup.add(cell);

                if (hasQueen) {
                    const queenGeo = new THREE.ConeGeometry(0.3, 0.8, 8);
                    const queenMat = new THREE.MeshPhongMaterial({ color: 0xff6b6b });
                    const queen = new THREE.Mesh(queenGeo, queenMat);
                    queen.position.set(startX + col * cellSize, 0.5, startZ + row * cellSize);
                    vizGroup.add(queen);
                }
            }
        }

        const label = this.createTextSprite('4 Queens', 512, 128, 48, 1);
        label.position.set(0, 5, 0);
        vizGroup.add(label);

        this.scene.add(vizGroup);
        this.algorithmObjects.push(vizGroup);
    }

    createBitVisualization(type) {
        const vizGroup = new THREE.Group();
        vizGroup.position.set(0, 5, 0);

        const bits = type === 'powerOfTwo' ? [1, 0, 0, 0] : [1, 1, 0, 1];
        const bitWidth = 1.5;
        const spacing = 0.3;
        const startX = -((bits.length - 1) * (bitWidth + spacing)) / 2;

        bits.forEach((bit, i) => {
            const geometry = new THREE.BoxGeometry(bitWidth, 2, 0.5);
            const material = new THREE.MeshPhongMaterial({
                color: bit ? 0x00d4ff : 0x333333,
                emissive: bit ? 0x00d4ff : 0x000000,
                emissiveIntensity: bit ? 0.4 : 0
            });
            const box = new THREE.Mesh(geometry, material);
            box.position.set(startX + i * (bitWidth + spacing), 1, 0);
            vizGroup.add(box);

            const label = this.createTextSprite(bit.toString(), 128, 128, 48, 0.8);
            label.position.set(startX + i * (bitWidth + spacing), 3.5, 0);
            vizGroup.add(label);
        });

        const value = type === 'powerOfTwo' ? 'n = 8' : 'n = 13';
        const valueLabel = this.createTextSprite(value, 512, 128, 48, 1);
        valueLabel.position.set(0, 6, 0);
        vizGroup.add(valueLabel);

        this.scene.add(vizGroup);
        this.algorithmObjects.push(vizGroup);
    }

    createDefaultVisualization() {
        const vizGroup = new THREE.Group();
        vizGroup.position.set(0, 5, 0);

        const geometry = new THREE.TorusKnotGeometry(3, 1, 100, 16);
        const material = new THREE.MeshPhongMaterial({
            color: 0x00d4ff,
            emissive: 0x00d4ff,
            emissiveIntensity: 0.2,
            wireframe: true
        });
        const knot = new THREE.Mesh(geometry, material);
        vizGroup.add(knot);

        vizGroup.userData.isAnimated = true;
        vizGroup.userData.mesh = knot;

        this.scene.add(vizGroup);
        this.algorithmObjects.push(vizGroup);
    }

    animateSortingBars(vizGroup) {
        vizGroup.userData.isAnimated = true;
        vizGroup.userData.time = 0;
    }

    create3DAnswerOptions() {
        const options = this.currentQuestion.options;
        const colors = [0x00d4ff, 0x7b2cbf, 0x1dd1a1, 0xfeca57];
        const positions = [
            new THREE.Vector3(-10, -2, 10),
            new THREE.Vector3(10, -2, 10),
            new THREE.Vector3(-10, -2, -5),
            new THREE.Vector3(10, -2, -5)
        ];

        options.forEach((option, index) => {
            const group = new THREE.Group();
            group.position.copy(positions[index]);

            const boxGeometry = new THREE.BoxGeometry(8, 2, 3);
            const boxMaterial = new THREE.MeshPhongMaterial({
                color: colors[index],
                transparent: true,
                opacity: 0.85,
                emissive: colors[index],
                emissiveIntensity: 0.2
            });
            const box = new THREE.Mesh(boxGeometry, boxMaterial);
            box.castShadow = true;
            box.userData = { optionIndex: index, isAnswer: true, parentGroup: group };
            group.add(box);

            const edges = new THREE.EdgesGeometry(boxGeometry);
            const lineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff });
            const wireframe = new THREE.LineSegments(edges, lineMaterial);
            group.add(wireframe);

            const label = this.createTextSprite(`${String.fromCharCode(65 + index)}. ${option}`, 1024, 128, 40, 1.2);
            label.position.y = 2.5;
            group.add(label);

            group.userData.originalY = -2;
            group.userData.floatOffset = Math.random() * Math.PI * 2;

            this.scene.add(group);
            this.algorithmObjects.push(group);
            this.answerBoxes.push(group);
        });
    }

    checkAnswer(selectedIndex) {
        if (this.isAnimating || this.isPaused) return;
        this.isAnimating = true;
        
        const isCorrect = selectedIndex === this.currentQuestion.correct;
        this.questionsAnswered++;

        const selectedGroup = this.answerBoxes[selectedIndex];
        if (selectedGroup && selectedGroup.children[0]) {
            const box = selectedGroup.children[0];
            if (isCorrect) {
                box.material.color.setHex(0x1dd1a1);
                box.material.emissive.setHex(0x1dd1a1);
                this.audioManager.playCorrect();
                this.addCombo();
            } else {
                box.material.color.setHex(0xff6b6b);
                box.material.emissive.setHex(0xff6b6b);
                this.audioManager.playWrong();
                this.resetCombo();
            }
        }

        const correctGroup = this.answerBoxes[this.currentQuestion.correct];
        if (correctGroup && correctGroup.children[0] && !isCorrect) {
            correctGroup.children[0].material.color.setHex(0x1dd1a1);
            correctGroup.children[0].material.emissive.setHex(0x1dd1a1);
        }

        if (isCorrect) {
            this.correctAnswers++;
            const settings = this.getDifficultySettings();
            const baseScore = 10 * this.level * settings.scoreMultiplier;
            const comboBonus = Math.floor(baseScore * (this.comboMultiplier - 1));
            const totalScore = baseScore + comboBonus;
            this.score += totalScore;
            
            // 显示得分浮动文字
            this.showFloatingText(`+${totalScore}`, 0x1dd1a1);
            
            const newLevel = Math.floor(this.correctAnswers / 5) + 1;
            if (newLevel > this.level) {
                this.level = newLevel;
                this.audioManager.playLevelUp();
                this.showFloatingText('升级!', 0xfeca57);
            }
            this.createSuccessParticles();
        } else {
            this.createFailEffect();
        }

        this.updateUI();
        this.showExplanation(isCorrect);
    }

    createSuccessParticles() {
        for (let i = 0; i < 50; i++) {
            const geometry = new THREE.SphereGeometry(0.2, 8, 8);
            const material = new THREE.MeshBasicMaterial({
                color: new THREE.Color().setHSL(Math.random(), 0.9, 0.6),
                transparent: true,
                opacity: 1
            });
            const particle = new THREE.Mesh(geometry, material);
            particle.position.set(
                (Math.random() - 0.5) * 20,
                Math.random() * 10,
                (Math.random() - 0.5) * 20
            );
            particle.userData = {
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 0.3,
                    Math.random() * 0.3 + 0.1,
                    (Math.random() - 0.5) * 0.3
                ),
                life: 1.0
            };
            this.scene.add(particle);
            this.particles.push(particle);
        }
    }

    createFailEffect() {
        this.answerBoxes.forEach(group => {
            group.userData.shake = 0.5;
        });
    }

    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('timer').textContent = this.timer;
    }

    startTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        
        this.timerInterval = setInterval(() => {
            if (!this.isPaused) {
                this.timer--;
                document.getElementById('timer').textContent = this.timer;
                
                if (this.timer <= 10 && this.timer > 0) {
                    this.audioManager.playCountdown();
                    document.getElementById('timer').classList.add('warning');
                } else {
                    document.getElementById('timer').classList.remove('warning');
                }
                
                if (this.timer <= 0) this.endGame();
            }
        }, 1000);
    }

    endGame() {
        this.isGameRunning = false;
        clearInterval(this.timerInterval);

        this.saveSessionStats();
        this.saveHighScore();
        this.audioManager.playGameOver();

        this.clearAlgorithmObjects();

        const accuracy = this.questionsAnswered > 0 
            ? Math.round((this.correctAnswers / this.questionsAnswered) * 100) 
            : 0;

        const resultText = accuracy >= 80 ? '🎉 太棒了！' : accuracy >= 60 ? '👍 不错！' : '💪 继续努力！';
        
        this.questionText = this.createTextSprite(`游戏结束 - ${resultText}`, 2048, 256, 64, 1.5);
        this.questionText.position.set(0, 12, 0);
        this.scene.add(this.questionText);

        const statsText = this.createTextSprite(
            `得分: ${this.score}  正确率: ${accuracy}%  关卡: ${this.level}`,
            2048, 128, 48, 1.2
        );
        statsText.position.set(0, 8, 0);
        this.scene.add(statsText);
        this.algorithmObjects.push(statsText);

        // 显示连击统计
        if (this.maxCombo > 1) {
            const comboText = this.createTextSprite(`最高连击: ${this.maxCombo}`, 1024, 128, 48, 1);
            comboText.position.set(0, 5, 0);
            this.scene.add(comboText);
            this.algorithmObjects.push(comboText);
        }

        if (this.score >= this.highScore && this.score > 0) {
            const highScoreText = this.createTextSprite('🏆 新纪录！', 1024, 128, 56, 1);
            highScoreText.position.set(0, 2, 0);
            this.scene.add(highScoreText);
            this.algorithmObjects.push(highScoreText);
        }

        this.createRestartButton();
        document.getElementById('pause-btn').classList.add('hidden');
        document.getElementById('combo-display').classList.add('hidden');
        document.getElementById('controls-hint').classList.remove('hidden');
    }

    createRestartButton() {
        const group = new THREE.Group();
        group.position.set(0, -2, 0);
        group.userData = { isRestart: true };

        const boxGeometry = new THREE.BoxGeometry(10, 2, 3);
        const boxMaterial = new THREE.MeshPhongMaterial({
            color: 0x00d4ff,
            transparent: true,
            opacity: 0.9,
            emissive: 0x00d4ff,
            emissiveIntensity: 0.3
        });
        const box = new THREE.Mesh(boxGeometry, boxMaterial);
        box.userData = { isRestart: true };
        group.add(box);

        const label = this.createTextSprite('重新开始', 1024, 128, 56, 1);
        label.position.y = 2.5;
        group.add(label);

        this.scene.add(group);
        this.answerBoxes.push(group);
        this.algorithmObjects.push(group);
    }

    restartGame() {
        this.score = 0;
        this.level = 1;
        this.combo = 0;
        this.maxCombo = 0;
        this.comboMultiplier = 1;
        
        const settings = this.getDifficultySettings();
        this.timer = settings.time;
        
        this.clearAlgorithmObjects();
        this.createCategoryButtons();
        this.updateUI();
        this.updateComboDisplay();
        
        document.getElementById('pause-btn').classList.add('hidden');
        document.getElementById('combo-display').classList.add('hidden');
        document.getElementById('controls-hint').classList.remove('hidden');
    }

    loadHighScore() {
        try {
            return parseInt(localStorage.getItem('algorithmGameHighScore')) || 0;
        } catch (e) {
            return 0;
        }
    }

    saveHighScore() {
        try {
            if (this.score > this.highScore) {
                this.highScore = this.score;
                localStorage.setItem('algorithmGameHighScore', this.highScore);
                document.getElementById('high-score-display').innerHTML = `🏆 最高分: <span>${this.highScore}</span>`;
            }
        } catch (e) {
            console.log('无法保存高分');
        }
    }

    setupEventListeners() {
        window.addEventListener('resize', () => this.onWindowResize());
        
        const canvas = document.getElementById('game-canvas');
        
        canvas.addEventListener('mousemove', (e) => {
            this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
            this.checkHover();
        });

        canvas.addEventListener('click', (e) => {
            this.onMouseClick(e);
        });

        document.addEventListener('keydown', (e) => {
            this.onKeyDown(e);
        });

        canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            this.mouse.x = (touch.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(touch.clientY / window.innerHeight) * 2 + 1;
            this.onMouseClick();
        }, { passive: false });
    }

    checkHover() {
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        const allObjects = [];
        this.objects.forEach(obj => {
            obj.traverse(child => {
                if (child.isMesh) allObjects.push(child);
            });
        });
        this.answerBoxes.forEach(group => {
            group.traverse(child => {
                if (child.isMesh) allObjects.push(child);
            });
        });

        const intersects = this.raycaster.intersectObjects(allObjects);

        if (intersects.length > 0) {
            const hovered = intersects[0].object;
            if (this.hoveredObject !== hovered) {
                this.hoveredObject = hovered;
                document.body.style.cursor = 'pointer';
                this.audioManager.playHover();
                
                if (hovered.userData.parentGroup) {
                    hovered.userData.parentGroup.scale.set(1.1, 1.1, 1.1);
                }
            }
        } else {
            if (this.hoveredObject) {
                if (this.hoveredObject.userData.parentGroup) {
                    this.hoveredObject.userData.parentGroup.scale.set(1, 1, 1);
                }
                this.hoveredObject = null;
                document.body.style.cursor = 'default';
            }
        }
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    onMouseClick(event) {
        if (event) event.preventDefault();
        
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        const allObjects = [];
        this.objects.forEach(obj => {
            obj.traverse(child => {
                if (child.isMesh) allObjects.push(child);
            });
        });
        this.answerBoxes.forEach(group => {
            group.traverse(child => {
                if (child.isMesh) allObjects.push(child);
            });
        });

        const intersects = this.raycaster.intersectObjects(allObjects);

        if (intersects.length > 0) {
            const clicked = intersects[0].object;
            this.audioManager.playClick();
            
            if (clicked.userData.isButton) {
                this.startGame(clicked.userData.category);
            } else if (clicked.userData.isAnswer) {
                this.checkAnswer(clicked.userData.optionIndex);
            } else if (clicked.userData.isRestart) {
                this.restartGame();
            }
        }
    }

    onKeyDown(event) {
        switch (event.key) {
            case 'Escape':
                if (this.isGameRunning) {
                    this.togglePause();
                }
                break;
            case '1':
            case '2':
            case '3':
            case '4':
                if (this.isGameRunning && !this.isPaused && !this.isAnimating) {
                    const index = parseInt(event.key) - 1;
                    if (index < this.answerBoxes.length) {
                        this.checkAnswer(index);
                    }
                }
                break;
            case ' ':
                event.preventDefault();
                if (this.isGameRunning) {
                    this.togglePause();
                }
                break;
        }
    }

    hideLoading() {
        setTimeout(() => {
            document.getElementById('loading-screen').classList.add('hidden');
        }, 1000);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const time = Date.now() * 0.001;

        if (this.stars) {
            this.stars.rotation.y += 0.0001;
        }

        this.objects.forEach(obj => {
            if (obj.userData.originalY !== undefined) {
                obj.position.y = obj.userData.originalY + Math.sin(time + obj.userData.floatOffset) * 0.3;
            }
            obj.rotation.y += 0.005;
        });

        this.answerBoxes.forEach(group => {
            if (group.userData.originalY !== undefined) {
                group.position.y = group.userData.originalY + Math.sin(time * 1.5 + (group.userData.floatOffset || 0)) * 0.2;
            }
            if (group.userData.shake > 0) {
                group.position.x += (Math.random() - 0.5) * group.userData.shake;
                group.userData.shake *= 0.9;
            }
        });

        this.algorithmObjects.forEach(obj => {
            if (obj.userData.isAnimated && obj.userData.mesh) {
                obj.userData.mesh.rotation.x += 0.01;
                obj.userData.mesh.rotation.y += 0.01;
            }
        });

        // 更新粒子
        this.particles.forEach((particle, index) => {
            particle.position.add(particle.userData.velocity);
            particle.userData.velocity.y -= 0.01;
            particle.userData.life -= 0.02;
            particle.material.opacity = particle.userData.life;

            if (particle.userData.life <= 0) {
                this.scene.remove(particle);
                this.particles.splice(index, 1);
            }
        });

        // 更新浮动文字
        this.floatingTexts.forEach((text, index) => {
            text.position.add(text.userData.velocity);
            text.userData.life -= 0.02;
            text.material.opacity = text.userData.life;

            if (text.userData.life <= 0) {
                this.scene.remove(text);
                this.floatingTexts.splice(index, 1);
            }
        });

        if (!this.isPaused) {
            this.camera.position.x += (this.mouse.x * 5 - this.camera.position.x) * 0.02;
            this.camera.position.y += (20 - this.mouse.y * 3 - this.camera.position.y) * 0.02;
        }
        this.camera.lookAt(0, 2, 0);

        this.renderer.render(this.scene, this.camera);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new AlgorithmGame3D();
});
