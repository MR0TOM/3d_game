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
        this.mouse = new THREE.Vector2();
        this.raycaster = new THREE.Raycaster();
        this.answerBoxes = [];
        this.questionText = null;
        this.isAnimating = false;
        
        this.init();
        this.setupEventListeners();
        this.animate();
        this.hideLoading();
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
            { name: 'strings', label: '字符串', color: 0x5f27cd }
        ];

        const radius = 15;
        categories.forEach((cat, index) => {
            const angle = (index / categories.length) * Math.PI * 2 - Math.PI / 2;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;

            const group = new THREE.Group();
            group.position.set(x, 0, z);
            group.userData = { category: cat.name, label: cat.label, isButton: true };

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
            box.userData = { category: cat.name, isButton: true };
            group.add(box);

            const edges = new THREE.EdgesGeometry(boxGeometry);
            const lineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff });
            const wireframe = new THREE.LineSegments(edges, lineMaterial);
            group.add(wireframe);

            const labelSprite = this.createTextSprite(cat.label, 256, 64);
            labelSprite.scale.set(5, 1.25, 1);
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
        ctx.fillText(text, width / 2, height / 2);

        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
        return new THREE.Sprite(material);
    }

    startGame(category) {
        this.currentCategory = category;
        this.isGameRunning = true;
        this.timer = 60;
        this.questionsAnswered = 0;
        this.correctAnswers = 0;

        this.clearCategoryButtons();
        this.loadNextQuestion();
        this.startTimer();
        this.updateUI();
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
        
        this.currentQuestion = questions[Math.floor(Math.random() * questions.length)];

        this.questionText = this.createTextSprite(this.currentQuestion.question, 1024, 128, 36);
        this.questionText.scale.set(25, 3.125, 1);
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

            const label = this.createTextSprite(val.toString(), 64, 32, 24);
            label.scale.set(1.5, 0.75, 1);
            label.position.set(startX + i * (barWidth + spacing), height + 1, 0);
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
            box.userData = { optionIndex: index, isAnswer: true };
            group.add(box);

            const edges = new THREE.EdgesGeometry(boxGeometry);
            const lineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff });
            const wireframe = new THREE.LineSegments(edges, lineMaterial);
            group.add(wireframe);

            const label = this.createTextSprite(`${String.fromCharCode(65 + index)}. ${option}`, 512, 64, 28);
            label.scale.set(8, 1, 1);
            label.position.y = 2;
            group.add(label);

            group.userData.originalY = -2;
            group.userData.floatOffset = Math.random() * Math.PI * 2;

            this.scene.add(group);
            this.algorithmObjects.push(group);
            this.answerBoxes.push(group);
        });
    }

    checkAnswer(selectedIndex) {
        if (this.isAnimating) return;
        this.isAnimating = true;
        
        const isCorrect = selectedIndex === this.currentQuestion.correct;
        this.questionsAnswered++;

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
            this.score += 10 * this.level;
            this.level = Math.floor(this.correctAnswers / 5) + 1;
            this.createSuccessParticles();
        } else {
            this.createFailEffect();
        }

        this.updateUI();

        setTimeout(() => {
            if (this.isGameRunning) {
                this.loadNextQuestion();
            }
        }, 2000);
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
            this.timer--;
            document.getElementById('timer').textContent = this.timer;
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

        const resultText = accuracy >= 80 ? '🎉 太棒了！' : accuracy >= 60 ? '👍 不错！' : '💪 继续努力！';
        
        this.questionText = this.createTextSprite(`游戏结束 - ${resultText}`, 1024, 128, 42);
        this.questionText.scale.set(25, 3.125, 1);
        this.questionText.position.set(0, 12, 0);
        this.scene.add(this.questionText);

        const statsText = this.createTextSprite(
            `得分: ${this.score}  正确率: ${accuracy}%  关卡: ${this.level}`,
            1024, 64, 32
        );
        statsText.scale.set(20, 1.25, 1);
        statsText.position.set(0, 8, 0);
        this.scene.add(statsText);
        this.algorithmObjects.push(statsText);

        this.createRestartButton();
    }

    createRestartButton() {
        const group = new THREE.Group();
        group.position.set(0, 3, 0);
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

        const label = this.createTextSprite('重新开始', 256, 64, 36);
        label.scale.set(6, 1.5, 1);
        label.position.y = 2;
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

        this.camera.position.x += (this.mouse.x * 5 - this.camera.position.x) * 0.02;
        this.camera.position.y += (20 - this.mouse.y * 3 - this.camera.position.y) * 0.02;
        this.camera.lookAt(0, 2, 0);

        this.renderer.render(this.scene, this.camera);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new AlgorithmGame3D();
});
