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
        this.combo = 0;
        this.maxCombo = 0;
        this.usedQuestions = new Set();
        this.settings = {
            sound: true,
            difficulty: 'normal',
            particles: true,
            animation: true
        };
        this.difficultySettings = {
            easy: { time: 90, scoreMultiplier: 0.8 },
            normal: { time: 60, scoreMultiplier: 1.0 },
            hard: { time: 45, scoreMultiplier: 1.5 },
            expert: { time: 30, scoreMultiplier: 2.0 }
        };
        this.audioContext = null;
        
        this.playerData = this.loadPlayerData();
        this.hints = 3;
        this.streak = 0;
        this.bestStreak = 0;
        this.doublePointsActive = false;
        this.doublePointsTimer = null;
        this.powerups = {
            time: 0,
            double: 0,
            skip: 0
        };
        this.isSpecialQuestion = false;
        
        this.achievements = this.initAchievements();
        
        this.init();
        this.initAudio();
        this.setupEventListeners();
        this.animate();
        this.hideLoading();
    }

    initAchievements() {
        return {
            firstWin: { id: 'firstWin', name: '初出茅庐', desc: '完成第一道题目', icon: '🎯', condition: (data) => data.totalQuestions >= 1, unlocked: false },
            combo5: { id: 'combo5', name: '小试牛刀', desc: '达成5连击', icon: '🔥', condition: (data) => data.maxCombo >= 5, unlocked: false },
            combo10: { id: 'combo10', name: '势如破竹', desc: '达成10连击', icon: '💥', condition: (data) => data.maxCombo >= 10, unlocked: false },
            combo20: { id: 'combo20', name: '无人能挡', desc: '达成20连击', icon: '⚡', condition: (data) => data.maxCombo >= 20, unlocked: false },
            streak3: { id: 'streak3', name: '稳定发挥', desc: '连续3局正确率80%以上', icon: '📈', condition: (data) => data.streak >= 3, unlocked: false },
            streak5: { id: 'streak5', name: '常胜将军', desc: '连续5局正确率80%以上', icon: '👑', condition: (data) => data.streak >= 5, unlocked: false },
            score100: { id: 'score100', name: '百分达人', desc: '单局得分超过100分', icon: '💯', condition: (data) => data.highScore >= 100, unlocked: false },
            score500: { id: 'score500', name: '高分选手', desc: '单局得分超过500分', icon: '🏅', condition: (data) => data.highScore >= 500, unlocked: false },
            score1000: { id: 'score1000', name: '算法大师', desc: '单局得分超过1000分', icon: '🏆', condition: (data) => data.highScore >= 1000, unlocked: false },
            level5: { id: 'level5', name: '初窥门径', desc: '达到关卡5', icon: '⭐', condition: (data) => data.maxLevel >= 5, unlocked: false },
            level10: { id: 'level10', name: '登堂入室', desc: '达到关卡10', icon: '🌟', condition: (data) => data.maxLevel >= 10, unlocked: false },
            level20: { id: 'level20', name: '炉火纯青', desc: '达到关卡20', icon: '💫', condition: (data) => data.maxLevel >= 20, unlocked: false },
            perfectGame: { id: 'perfectGame', name: '完美表现', desc: '一局全部答对', icon: '💎', condition: (data) => data.perfectGames >= 1, unlocked: false },
            questions50: { id: 'questions50', name: '勤学好问', desc: '累计回答50道题目', icon: '📚', condition: (data) => data.totalQuestions >= 50, unlocked: false },
            questions200: { id: 'questions200', name: '学富五车', desc: '累计回答200道题目', icon: '🎓', condition: (data) => data.totalQuestions >= 200, unlocked: false },
            allCategories: { id: 'allCategories', name: '全能选手', desc: '在所有类别都有正确记录', icon: '🎪', condition: (data) => Object.keys(data.categoryProgress || {}).length >= 11, unlocked: false },
            speedDemon: { id: 'speedDemon', name: '闪电手', desc: '5秒内答对一道题', icon: '⚡', condition: (data) => data.fastAnswers >= 1, unlocked: false },
            survivor: { id: 'survivor', name: '绝地求生', desc: '时间剩余5秒时答对10题以上', icon: '🏃', condition: (data) => data.comebackWins >= 1, unlocked: false }
        };
    }

    loadPlayerData() {
        const saved = localStorage.getItem('algorithmGamePlayerData');
        if (saved) {
            return JSON.parse(saved);
        }
        return {
            totalScore: 0,
            totalQuestions: 0,
            totalCorrect: 0,
            highScore: 0,
            maxLevel: 1,
            maxCombo: 0,
            streak: 0,
            bestStreak: 0,
            perfectGames: 0,
            fastAnswers: 0,
            comebackWins: 0,
            playerLevel: 1,
            playerExp: 0,
            unlockedAchievements: [],
            categoryProgress: {},
            gamesPlayed: 0
        };
    }

    savePlayerData() {
        localStorage.setItem('algorithmGamePlayerData', JSON.stringify(this.playerData));
    }

    getExpForLevel(level) {
        return Math.floor(100 * Math.pow(1.5, level - 1));
    }

    getPlayerRank() {
        const ranks = [
            { level: 1, name: '新手', icon: '🌱' },
            { level: 3, name: '学徒', icon: '📖' },
            { level: 5, name: '熟练者', icon: '⚔️' },
            { level: 8, name: '专家', icon: '🎯' },
            { level: 12, name: '大师', icon: '👑' },
            { level: 16, name: '宗师', icon: '🏆' },
            { level: 20, name: '传奇', icon: '💫' },
            { level: 25, name: '神话', icon: '🌟' }
        ];
        
        for (let i = ranks.length - 1; i >= 0; i--) {
            if (this.playerData.playerLevel >= ranks[i].level) {
                return ranks[i];
            }
        }
        return ranks[0];
    }

    addExp(amount) {
        this.playerData.playerExp += amount;
        const expNeeded = this.getExpForLevel(this.playerData.playerLevel);
        
        while (this.playerData.playerExp >= expNeeded) {
            this.playerData.playerExp -= expNeeded;
            this.playerData.playerLevel++;
            this.showRankUp();
        }
        
        this.updateExpBar();
        this.savePlayerData();
    }

    updateExpBar() {
        const expNeeded = this.getExpForLevel(this.playerData.playerLevel);
        const percentage = (this.playerData.playerExp / expNeeded) * 100;
        document.getElementById('exp-bar').style.width = percentage + '%';
        document.getElementById('exp-text').textContent = `Lv.${this.playerData.playerLevel} - ${this.playerData.playerExp}/${expNeeded}`;
    }

    showRankUp() {
        const rank = this.getPlayerRank();
        document.getElementById('new-rank').textContent = `${rank.icon} ${rank.name}`;
        document.getElementById('rank-up-notification').classList.remove('hidden');
        this.playSound('levelup');
        
        setTimeout(() => {
            document.getElementById('rank-up-notification').classList.add('hidden');
        }, 2000);
    }

    checkAchievements() {
        const data = {
            totalQuestions: this.playerData.totalQuestions,
            maxCombo: this.playerData.maxCombo,
            streak: this.playerData.streak,
            highScore: this.playerData.highScore,
            maxLevel: this.playerData.maxLevel,
            perfectGames: this.playerData.perfectGames,
            fastAnswers: this.playerData.fastAnswers,
            comebackWins: this.playerData.comebackWins,
            categoryProgress: this.playerData.categoryProgress
        };

        for (const key in this.achievements) {
            const achievement = this.achievements[key];
            if (!achievement.unlocked && achievement.condition(data)) {
                this.unlockAchievement(achievement);
            }
        }
    }

    unlockAchievement(achievement) {
        achievement.unlocked = true;
        if (!this.playerData.unlockedAchievements.includes(achievement.id)) {
            this.playerData.unlockedAchievements.push(achievement.id);
            this.savePlayerData();
        }
        
        document.getElementById('unlock-name').textContent = `${achievement.icon} ${achievement.name}`;
        document.getElementById('achievement-notification').classList.remove('hidden');
        this.playSound('levelup');
        
        this.addExp(50);
        
        setTimeout(() => {
            document.getElementById('achievement-notification').classList.add('hidden');
        }, 3000);
    }

    showAchievementPanel() {
        const panel = document.getElementById('achievement-panel');
        const list = document.getElementById('achievement-list');
        
        document.getElementById('total-achievements').textContent = this.playerData.unlockedAchievements.length;
        document.getElementById('total-score').textContent = this.playerData.totalScore;
        const rank = this.getPlayerRank();
        document.getElementById('player-rank').textContent = `${rank.icon} ${rank.name}`;
        
        list.innerHTML = '';
        
        for (const key in this.achievements) {
            const achievement = this.achievements[key];
            const isUnlocked = this.playerData.unlockedAchievements.includes(achievement.id);
            
            const item = document.createElement('div');
            item.className = `achievement-item ${isUnlocked ? 'unlocked' : 'locked'}`;
            item.innerHTML = `
                <div class="achievement-item-icon">${isUnlocked ? achievement.icon : '🔒'}</div>
                <div class="achievement-item-info">
                    <div class="achievement-item-name">${achievement.name}</div>
                    <div class="achievement-item-desc">${achievement.desc}</div>
                </div>
            `;
            list.appendChild(item);
        }
        
        panel.classList.remove('hidden');
    }

    useHint() {
        if (this.hints <= 0 || !this.isGameRunning || this.isPaused) return;
        
        this.hints--;
        document.getElementById('hint-btn').title = `提示 (剩余: ${this.hints})`;
        
        const wrongIndex = this.answerBoxes.findIndex((group, index) => 
            index !== this.currentQuestion.correct
        );
        
        if (wrongIndex !== -1) {
            const wrongGroup = this.answerBoxes[wrongIndex];
            if (wrongGroup && wrongGroup.children[0]) {
                wrongGroup.children[0].material.opacity = 0.3;
                wrongGroup.children[0].material.color.setHex(0x333333);
            }
        }
        
        this.playSound('click');
    }

    showStreak() {
        const streakDisplay = document.getElementById('streak-display');
        document.getElementById('streak-count').textContent = this.streak;
        streakDisplay.classList.remove('hidden');
    }

    hideStreak() {
        document.getElementById('streak-display').classList.add('hidden');
    }

    showBonus(text) {
        const bonusIndicator = document.getElementById('bonus-indicator');
        document.getElementById('bonus-text').textContent = text;
        bonusIndicator.classList.remove('hidden');
        
        setTimeout(() => {
            bonusIndicator.classList.add('hidden');
        }, 2000);
    }

    activateDoublePoints() {
        if (this.powerups.double <= 0) return;
        
        this.powerups.double--;
        this.doublePointsActive = true;
        document.getElementById('double-points-indicator').classList.remove('hidden');
        this.updatePowerupDisplay();
        
        if (this.doublePointsTimer) clearTimeout(this.doublePointsTimer);
        this.doublePointsTimer = setTimeout(() => {
            this.doublePointsActive = false;
            document.getElementById('double-points-indicator').classList.add('hidden');
        }, 30000);
    }

    useTimePowerup() {
        if (this.powerups.time <= 0) return;
        
        this.powerups.time--;
        this.timer += 15;
        this.updateUI();
        this.updatePowerupDisplay();
        this.showBonus('+15秒');
        this.playSound('correct');
    }

    useSkipPowerup() {
        if (this.powerups.skip <= 0 || !this.isGameRunning) return;
        
        this.powerups.skip--;
        this.updatePowerupDisplay();
        this.loadNextQuestion();
        this.playSound('click');
    }

    updatePowerupDisplay() {
        const display = document.getElementById('powerup-display');
        
        if (this.powerups.time > 0 || this.powerups.double > 0 || this.powerups.skip > 0) {
            display.classList.remove('hidden');
        } else {
            display.classList.add('hidden');
        }
        
        document.getElementById('powerup-time-count').textContent = this.powerups.time;
        document.getElementById('powerup-double-count').textContent = this.powerups.double;
        document.getElementById('powerup-skip-count').textContent = this.powerups.skip;
        
        document.getElementById('powerup-time').style.display = this.powerups.time > 0 ? 'flex' : 'none';
        document.getElementById('powerup-double').style.display = this.powerups.double > 0 ? 'flex' : 'none';
        document.getElementById('powerup-skip').style.display = this.powerups.skip > 0 ? 'flex' : 'none';
    }

    checkSpecialQuestion() {
        if (Math.random() < 0.1) {
            this.isSpecialQuestion = true;
            this.showSpecialQuestionNotification();
            return true;
        }
        this.isSpecialQuestion = false;
        return false;
    }

    showSpecialQuestionNotification() {
        const notification = document.createElement('div');
        notification.className = 'special-question';
        notification.textContent = '⭐ 特殊题目! 双倍经验!';
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 1000);
    }

    awardPowerup() {
        const rewards = ['time', 'double', 'skip'];
        const reward = rewards[Math.floor(Math.random() * rewards.length)];
        this.powerups[reward]++;
        this.updatePowerupDisplay();
        
        const names = { time: '⏱️ 时间+15秒道具', double: '✨ 双倍得分道具', skip: '⏭️ 跳过题目道具' };
        this.showBonus(`获得 ${names[reward]}`);
    }

    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }

    playSound(type) {
        if (!this.settings.sound || !this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        const now = this.audioContext.currentTime;
        
        switch (type) {
            case 'correct':
                oscillator.frequency.setValueAtTime(523.25, now);
                oscillator.frequency.setValueAtTime(659.25, now + 0.1);
                oscillator.frequency.setValueAtTime(783.99, now + 0.2);
                gainNode.gain.setValueAtTime(0.3, now);
                gainNode.gain.exponentialDecayTo && gainNode.gain.exponentialDecayTo(0.01, now + 0.3);
                oscillator.start(now);
                oscillator.stop(now + 0.3);
                break;
            case 'wrong':
                oscillator.frequency.setValueAtTime(200, now);
                oscillator.frequency.setValueAtTime(150, now + 0.1);
                gainNode.gain.setValueAtTime(0.3, now);
                oscillator.start(now);
                oscillator.stop(now + 0.2);
                break;
            case 'combo':
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(880, now);
                oscillator.frequency.setValueAtTime(1046.5, now + 0.05);
                oscillator.frequency.setValueAtTime(1318.5, now + 0.1);
                gainNode.gain.setValueAtTime(0.2, now);
                oscillator.start(now);
                oscillator.stop(now + 0.15);
                break;
            case 'levelup':
                for (let i = 0; i < 5; i++) {
                    const osc = this.audioContext.createOscillator();
                    const gain = this.audioContext.createGain();
                    osc.connect(gain);
                    gain.connect(this.audioContext.destination);
                    osc.frequency.setValueAtTime(440 * Math.pow(2, i / 4), now + i * 0.1);
                    gain.gain.setValueAtTime(0.2, now + i * 0.1);
                    gain.gain.setValueAtTime(0.01, now + i * 0.1 + 0.15);
                    osc.start(now + i * 0.1);
                    osc.stop(now + i * 0.1 + 0.15);
                }
                break;
            case 'click':
                oscillator.frequency.setValueAtTime(600, now);
                gainNode.gain.setValueAtTime(0.1, now);
                gainNode.gain.setValueAtTime(0.01, now + 0.05);
                oscillator.start(now);
                oscillator.stop(now + 0.05);
                break;
        }
    }

    init() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x000511);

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
            { name: 'sorts', label: '排序算法', color: 0x00d4ff },
            { name: 'search', label: '搜索算法', color: 0x7b2cbf },
            { name: 'graphs', label: '图算法', color: 0x1dd1a1 },
            { name: 'trees', label: '树算法', color: 0xfeca57 },
            { name: 'dp', label: '动态规划', color: 0xff6b6b },
            { name: 'backtracking', label: '回溯算法', color: 0xff9ff3 },
            { name: 'bitmanipulation', label: '位运算', color: 0x54a0ff },
            { name: 'strings', label: '字符串', color: 0x5f27cd },
            { name: 'greedy', label: '贪心算法', color: 0xf368e0 },
            { name: 'divideconquer', label: '分治算法', color: 0x10ac84 },
            { name: 'hash', label: '哈希算法', color: 0xee5253 }
        ];

        const radius = 18;
        categories.forEach((cat, index) => {
            const angle = (index / categories.length) * Math.PI * 2 - Math.PI / 2;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;

            const group = new THREE.Group();
            group.position.set(x, 0, z);
            group.userData = { category: cat.name, label: cat.label, isButton: true };

            const boxGeometry = new THREE.BoxGeometry(4.5, 1.8, 4.5);
            const boxMaterial = new THREE.MeshPhongMaterial({
                color: cat.color,
                transparent: true,
                opacity: 0.9,
                emissive: cat.color,
                emissiveIntensity: 0.3
            });
            const box = new THREE.Mesh(boxGeometry, boxMaterial);
            box.castShadow = true;
            box.userData = { category: cat.name, isButton: true };
            group.add(box);

            const edges = new THREE.EdgesGeometry(boxGeometry);
            const lineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff });
            const wireframe = new THREE.LineSegments(edges, lineMaterial);
            group.add(wireframe);

            const labelSprite = this.createTextSprite(cat.label, 256, 80, 40);
            labelSprite.scale.set(5.5, 1.7, 1);
            labelSprite.position.y = 2.5;
            group.add(labelSprite);

            group.userData.originalY = 0;
            group.userData.floatOffset = Math.random() * Math.PI * 2;

            this.scene.add(group);
            this.objects.push(group);
        });
    }

    createTextSprite(text, width = 512, height = 128, fontSize = 48) {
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
        ctx.shadowColor = '#00d4ff';
        ctx.shadowBlur = 10;
        ctx.fillText(text, width / 2, height / 2);

        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
        return new THREE.Sprite(material);
    }

    startGame(category) {
        this.currentCategory = category;
        this.isGameRunning = true;
        this.isPaused = false;
        this.timer = this.difficultySettings[this.settings.difficulty].time;
        this.questionsAnswered = 0;
        this.correctAnswers = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.usedQuestions.clear();
        this.hints = 3;
        this.streak = 0;
        this.questionStartTime = Date.now();
        this.isSpecialQuestion = false;

        document.getElementById('hint-btn').title = `提示 (剩余: ${this.hints})`;
        this.updateExpBar();

        this.clearCategoryButtons();
        this.loadNextQuestion();
        this.startTimer();
        this.updateUI();
        this.playSound('click');
    }

    pauseGame() {
        if (!this.isGameRunning) return;
        this.isPaused = true;
        clearInterval(this.timerInterval);
        
        document.getElementById('pause-menu').classList.remove('hidden');
        document.getElementById('pause-score').textContent = this.score;
        const accuracy = this.questionsAnswered > 0 
            ? Math.round((this.correctAnswers / this.questionsAnswered) * 100) 
            : 0;
        document.getElementById('pause-accuracy').textContent = accuracy + '%';
    }

    resumeGame() {
        if (!this.isPaused) return;
        this.isPaused = false;
        document.getElementById('pause-menu').classList.add('hidden');
        this.startTimer();
    }

    togglePause() {
        if (this.isPaused) {
            this.resumeGame();
        } else {
            this.pauseGame();
        }
    }

    openSettings() {
        document.getElementById('settings-panel').classList.remove('hidden');
        document.getElementById('sound-toggle').checked = this.settings.sound;
        document.getElementById('difficulty-select').value = this.settings.difficulty;
        document.getElementById('particles-toggle').checked = this.settings.particles;
        document.getElementById('animation-toggle').checked = this.settings.animation;
    }

    closeSettings() {
        this.settings.sound = document.getElementById('sound-toggle').checked;
        this.settings.difficulty = document.getElementById('difficulty-select').value;
        this.settings.particles = document.getElementById('particles-toggle').checked;
        this.settings.animation = document.getElementById('animation-toggle').checked;
        document.getElementById('settings-panel').classList.add('hidden');
    }

    showExplanation(explanation) {
        document.getElementById('explanation-text').textContent = explanation;
        document.getElementById('explanation-modal').classList.remove('hidden');
    }

    hideExplanation() {
        document.getElementById('explanation-modal').classList.add('hidden');
        if (this.isGameRunning) {
            this.loadNextQuestion();
        }
    }

    showCombo() {
        const comboDisplay = document.getElementById('combo-display');
        document.getElementById('combo-count').textContent = this.combo;
        comboDisplay.classList.remove('hidden');
        comboDisplay.style.animation = 'none';
        comboDisplay.offsetHeight;
        comboDisplay.style.animation = 'comboPopup 0.5s ease-out forwards';
        
        setTimeout(() => {
            comboDisplay.classList.add('hidden');
        }, 500);
    }

    showLevelUp() {
        const levelUpDiv = document.createElement('div');
        levelUpDiv.className = 'level-up';
        levelUpDiv.textContent = `关卡 ${this.level}!`;
        document.body.appendChild(levelUpDiv);
        
        setTimeout(() => {
            levelUpDiv.remove();
        }, 1000);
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
    }

    loadNextQuestion() {
        this.clearAlgorithmObjects();
        this.isAnimating = false;

        const questions = AlgorithmQuestions[this.currentCategory];
        if (!questions || questions.length === 0) return;
        
        const availableQuestions = questions.filter(q => !this.usedQuestions.has(q.id));
        if (availableQuestions.length === 0) {
            this.usedQuestions.clear();
            this.currentQuestion = questions[Math.floor(Math.random() * questions.length)];
        } else {
            this.currentQuestion = availableQuestions[Math.floor(Math.random() * availableQuestions.length)];
        }
        this.usedQuestions.add(this.currentQuestion.id);
        
        this.questionStartTime = Date.now();
        this.checkSpecialQuestion();

        this.questionText = this.createTextSprite(this.currentQuestion.question, 1024, 160, 48);
        this.questionText.scale.set(28, 4.375, 1);
        this.questionText.position.set(0, 15, 0);
        this.scene.add(this.questionText);

        this.create3DVisualization();
        this.create3DAnswerOptions();
    }

    create3DVisualization() {
        const vizGroup = new THREE.Group();
        vizGroup.position.set(0, 5, 0);

        const arr = [64, 34, 25, 12, 22, 11, 90];
        const maxVal = Math.max(...arr);
        const barWidth = 2;
        const spacing = 0.5;
        const startX = -((arr.length - 1) * (barWidth + spacing)) / 2;

        arr.forEach((val, i) => {
            const height = (val / maxVal) * 8;
            const geometry = new THREE.BoxGeometry(barWidth, height, barWidth);
            const material = new THREE.MeshPhongMaterial({
                color: i < 2 ? 0xfeca57 : 0x00d4ff,
                emissive: i < 2 ? 0xfeca57 : 0x00d4ff,
                emissiveIntensity: 0.3,
                transparent: true,
                opacity: 0.9
            });
            const bar = new THREE.Mesh(geometry, material);
            bar.position.set(startX + i * (barWidth + spacing), height / 2, 0);
            bar.castShadow = true;
            bar.userData = { value: val, index: i };
            vizGroup.add(bar);

            const label = this.createTextSprite(val.toString(), 64, 40, 28);
            label.scale.set(1.8, 1.1, 1);
            label.position.set(startX + i * (barWidth + spacing), height + 1.2, 0);
            vizGroup.add(label);
        });

        this.scene.add(vizGroup);
        this.algorithmObjects.push(vizGroup);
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

            const boxGeometry = new THREE.BoxGeometry(10, 2.5, 3);
            const boxMaterial = new THREE.MeshPhongMaterial({
                color: colors[index],
                transparent: true,
                opacity: 0.85,
                emissive: colors[index],
                emissiveIntensity: 0.2
            });
            const box = new THREE.Mesh(boxGeometry, boxMaterial);
            box.castShadow = true;
            box.userData = { optionIndex: index, isAnswer: true };
            group.add(box);

            const edges = new THREE.EdgesGeometry(boxGeometry);
            const lineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff });
            const wireframe = new THREE.LineSegments(edges, lineMaterial);
            group.add(wireframe);

            const label = this.createTextSprite(`${String.fromCharCode(65 + index)}. ${option}`, 512, 80, 36);
            label.scale.set(10, 1.56, 1);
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
        
        const answerTime = (Date.now() - this.questionStartTime) / 1000;
        const isFastAnswer = answerTime < 5;

        const selectedGroup = this.answerBoxes[selectedIndex];
        if (selectedGroup && selectedGroup.children[0]) {
            const box = selectedGroup.children[0];
            if (isCorrect) {
                box.material.color.setHex(0x1dd1a1);
                box.material.emissive.setHex(0x1dd1a1);
            } else {
                box.material.color.setHex(0xff6b6b);
                box.material.emissive.setHex(0xff6b6b);
            }
        }

        const correctGroup = this.answerBoxes[this.currentQuestion.correct];
        if (correctGroup && correctGroup.children[0] && !isCorrect) {
            correctGroup.children[0].material.color.setHex(0x1dd1a1);
            correctGroup.children[0].material.emissive.setHex(0x1dd1a1);
        }

        if (isCorrect) {
            this.correctAnswers++;
            this.combo++;
            if (this.combo > this.maxCombo) this.maxCombo = this.combo;
            
            const comboBonus = Math.floor(this.combo / 3);
            const baseScore = 10 * this.level;
            const multiplier = this.difficultySettings[this.settings.difficulty].scoreMultiplier;
            let totalScore = Math.floor((baseScore + comboBonus * 5) * multiplier);
            
            if (this.doublePointsActive) {
                totalScore *= 2;
            }
            
            if (this.isSpecialQuestion) {
                totalScore *= 2;
                this.showBonus('特殊题目奖励!');
            }
            
            this.score += totalScore;
            
            const newLevel = Math.floor(this.correctAnswers / 5) + 1;
            if (newLevel > this.level) {
                this.level = newLevel;
                this.playSound('levelup');
                this.showLevelUp();
            } else {
                this.playSound('correct');
            }
            
            if (this.combo >= 3) {
                this.playSound('combo');
                this.showCombo();
            }
            
            if (isFastAnswer) {
                this.showBonus('闪电手! +5分');
                this.score += 5;
            }
            
            if (this.settings.particles) {
                this.createSuccessParticles();
            }
            
            if (Math.random() < 0.15) {
                this.awardPowerup();
            }
            
            this.addExp(10 + (this.isSpecialQuestion ? 10 : 0));
            
            if (!this.playerData.categoryProgress[this.currentCategory]) {
                this.playerData.categoryProgress[this.currentCategory] = 0;
            }
            this.playerData.categoryProgress[this.currentCategory]++;
            
            if (isFastAnswer) {
                this.playerData.fastAnswers++;
            }
            
            if (this.timer <= 5 && this.correctAnswers >= 10) {
                this.playerData.comebackWins++;
            }
        } else {
            this.combo = 0;
            this.playSound('wrong');
            this.createFailEffect();
        }

        this.updateUI();
        this.checkAchievements();

        setTimeout(() => {
            if (this.isGameRunning && !this.isPaused) {
                this.showExplanation(this.currentQuestion.explanation);
            }
        }, 1500);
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
        
        const timerElement = document.getElementById('timer');
        if (this.timer <= 10 && this.timer > 0) {
            timerElement.parentElement.classList.add('time-warning');
        } else {
            timerElement.parentElement.classList.remove('time-warning');
        }
    }

    startTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        
        this.timerInterval = setInterval(() => {
            if (this.isPaused) return;
            
            this.timer--;
            document.getElementById('timer').textContent = this.timer;
            
            if (this.timer <= 10 && this.timer > 0) {
                document.getElementById('timer').parentElement.classList.add('time-warning');
            }
            
            if (this.timer <= 0) this.endGame();
        }, 1000);
    }

    endGame() {
        this.isGameRunning = false;
        clearInterval(this.timerInterval);

        this.clearAlgorithmObjects();

        const accuracy = this.questionsAnswered > 0 
            ? Math.round((this.correctAnswers / this.questionsAnswered) * 100) 
            : 0;

        this.playerData.totalScore += this.score;
        this.playerData.totalQuestions += this.questionsAnswered;
        this.playerData.totalCorrect += this.correctAnswers;
        this.playerData.gamesPlayed++;
        
        if (this.score > this.playerData.highScore) {
            this.playerData.highScore = this.score;
        }
        if (this.level > this.playerData.maxLevel) {
            this.playerData.maxLevel = this.level;
        }
        if (this.maxCombo > this.playerData.maxCombo) {
            this.playerData.maxCombo = this.maxCombo;
        }
        
        if (accuracy >= 80) {
            this.streak++;
            if (this.streak > this.playerData.bestStreak) {
                this.playerData.bestStreak = this.streak;
            }
            this.playerData.streak = this.streak;
            this.showStreak();
        } else {
            this.streak = 0;
            this.playerData.streak = 0;
            this.hideStreak();
        }
        
        if (this.questionsAnswered > 0 && this.correctAnswers === this.questionsAnswered) {
            this.playerData.perfectGames++;
        }
        
        this.savePlayerData();
        this.checkAchievements();

        const resultText = accuracy >= 80 ? '🎉 太棒了！' : accuracy >= 60 ? '👍 不错！' : '💪 继续努力！';
        
        this.questionText = this.createTextSprite(`游戏结束 - ${resultText}`, 1024, 160, 52);
        this.questionText.scale.set(28, 4.375, 1);
        this.questionText.position.set(0, 12, 0);
        this.scene.add(this.questionText);

        const statsText = this.createTextSprite(
            `得分: ${this.score}  正确率: ${accuracy}%  关卡: ${this.level}  最大连击: ${this.maxCombo}`,
            1024, 80, 36
        );
        statsText.scale.set(25, 1.95, 1);
        statsText.position.set(0, 8, 0);
        this.scene.add(statsText);
        this.algorithmObjects.push(statsText);

        this.createRestartButton();
    }

    createRestartButton() {
        const group = new THREE.Group();
        group.position.set(0, 3, 0);
        group.userData = { isRestart: true };

        const boxGeometry = new THREE.BoxGeometry(12, 2.5, 3);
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

        const label = this.createTextSprite('重新开始', 256, 80, 44);
        label.scale.set(7, 2.2, 1);
        label.position.y = 2.5;
        group.add(label);

        this.scene.add(group);
        this.answerBoxes.push(group);
        this.algorithmObjects.push(group);
    }

    restartGame() {
        this.score = 0;
        this.level = 1;
        this.timer = 60;
        
        this.clearAlgorithmObjects();
        this.createCategoryButtons();
        this.updateUI();
    }

    setupEventListeners() {
        window.addEventListener('resize', () => this.onWindowResize());
        
        document.getElementById('game-canvas').addEventListener('mousemove', (e) => {
            this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
        });

        document.getElementById('game-canvas').addEventListener('click', (e) => {
            this.onMouseClick(e);
        });

        document.getElementById('pause-btn').addEventListener('click', () => {
            this.playSound('click');
            this.togglePause();
        });

        document.getElementById('settings-btn').addEventListener('click', () => {
            this.playSound('click');
            if (this.isGameRunning) {
                this.pauseGame();
            }
            this.openSettings();
        });

        document.getElementById('resume-btn').addEventListener('click', () => {
            this.playSound('click');
            this.resumeGame();
        });

        document.getElementById('restart-from-pause-btn').addEventListener('click', () => {
            this.playSound('click');
            this.restartGame();
        });

        document.getElementById('quit-btn').addEventListener('click', () => {
            this.playSound('click');
            this.restartGame();
        });

        document.getElementById('close-settings-btn').addEventListener('click', () => {
            this.playSound('click');
            this.closeSettings();
        });

        document.getElementById('close-explanation-btn').addEventListener('click', () => {
            this.playSound('click');
            this.hideExplanation();
        });

        document.getElementById('achievement-btn').addEventListener('click', () => {
            this.playSound('click');
            this.showAchievementPanel();
        });

        document.getElementById('close-achievement-btn').addEventListener('click', () => {
            this.playSound('click');
            document.getElementById('achievement-panel').classList.add('hidden');
        });

        document.getElementById('hint-btn').addEventListener('click', () => {
            this.useHint();
        });

        document.getElementById('powerup-time').addEventListener('click', () => {
            this.useTimePowerup();
        });

        document.getElementById('powerup-double').addEventListener('click', () => {
            this.activateDoublePoints();
        });

        document.getElementById('powerup-skip').addEventListener('click', () => {
            this.useSkipPowerup();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (document.getElementById('settings-panel').classList.contains('hidden') === false) {
                    this.closeSettings();
                } else if (document.getElementById('explanation-modal').classList.contains('hidden') === false) {
                    this.hideExplanation();
                } else if (document.getElementById('achievement-panel').classList.contains('hidden') === false) {
                    document.getElementById('achievement-panel').classList.add('hidden');
                } else if (this.isGameRunning) {
                    this.togglePause();
                }
            }
            
            if (e.key === 'h' || e.key === 'H') {
                this.useHint();
            }
        });
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    onMouseClick(event) {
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
            
            if (clicked.userData.isButton) {
                this.startGame(clicked.userData.category);
            } else if (clicked.userData.isAnswer) {
                this.checkAnswer(clicked.userData.optionIndex);
            } else if (clicked.userData.isRestart) {
                this.restartGame();
            }
        }
    }

    hideLoading() {
        setTimeout(() => {
            document.getElementById('loading-screen').classList.add('hidden');
        }, 1000);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        if (this.isPaused) {
            this.renderer.render(this.scene, this.camera);
            return;
        }

        const time = Date.now() * 0.001;

        if (this.stars && this.settings.animation) {
            this.stars.rotation.y += 0.0001;
        }

        if (this.settings.animation) {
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
        }

        if (this.settings.particles) {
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
        }

        this.camera.position.x += (this.mouse.x * 5 - this.camera.position.x) * 0.02;
        this.camera.position.y += (20 - this.mouse.y * 3 - this.camera.position.y) * 0.02;
        this.camera.lookAt(0, 2, 0);

        this.renderer.render(this.scene, this.camera);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new AlgorithmGame3D();
});
