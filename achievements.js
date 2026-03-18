const ACHIEVEMENTS = {
    firstSteps: {
        id: 'firstSteps',
        name: '初出茅庐',
        description: '完成第一题',
        icon: '🌱',
        condition: (stats) => stats.totalAnswered >= 1,
        unlocked: false
    },
    quickLearner: {
        id: 'quickLearner',
        name: '学习达人',
        description: '累计答对10题',
        icon: '📚',
        condition: (stats) => stats.totalCorrect >= 10,
        unlocked: false
    },
    masterStudent: {
        id: 'masterStudent',
        name: '学霸',
        description: '累计答对50题',
        icon: '🎓',
        condition: (stats) => stats.totalCorrect >= 50,
        unlocked: false
    },
    algorithmExpert: {
        id: 'algorithmExpert',
        name: '算法专家',
        description: '累计答对100题',
        icon: '👨‍💻',
        condition: (stats) => stats.totalCorrect >= 100,
        unlocked: false
    },
    perfectScore: {
        id: 'perfectScore',
        name: '完美主义者',
        description: '单局游戏正确率达到100%（至少答对10题）',
        icon: '💎',
        condition: (stats, session) => session.answered >= 10 && session.correct === session.answered,
        unlocked: false
    },
    speedRunner: {
        id: 'speedRunner',
        name: '闪电侠',
        description: '在困难模式下答对20题',
        icon: '⚡',
        condition: (stats, session, difficulty) => difficulty === 'hard' && session.correct >= 20,
        unlocked: false
    },
    comboMaster: {
        id: 'comboMaster',
        name: '连击大师',
        description: '达成10连击',
        icon: '🔥',
        condition: (stats, session) => session.maxCombo >= 10,
        unlocked: false
    },
    comboKing: {
        id: 'comboKing',
        name: '连击之王',
        description: '达成20连击',
        icon: '👑',
        condition: (stats, session) => stats.maxCombo >= 20,
        unlocked: false
    },
    sortSpecialist: {
        id: 'sortSpecialist',
        name: '排序专家',
        description: '在排序算法类别答对20题',
        icon: '📊',
        condition: (stats) => stats.categoryCorrect.sorts >= 20,
        unlocked: false
    },
    searchSpecialist: {
        id: 'searchSpecialist',
        name: '搜索专家',
        description: '在搜索算法类别答对20题',
        icon: '🔍',
        condition: (stats) => stats.categoryCorrect.search >= 20,
        unlocked: false
    },
    graphSpecialist: {
        id: 'graphSpecialist',
        name: '图论专家',
        description: '在图算法类别答对20题',
        icon: '🕸️',
        condition: (stats) => stats.categoryCorrect.graphs >= 20,
        unlocked: false
    },
    treeSpecialist: {
        id: 'treeSpecialist',
        name: '树结构专家',
        description: '在树算法类别答对20题',
        icon: '🌳',
        condition: (stats) => stats.categoryCorrect.trees >= 20,
        unlocked: false
    },
    dpSpecialist: {
        id: 'dpSpecialist',
        name: '动态规划专家',
        description: '在动态规划类别答对20题',
        icon: '📈',
        condition: (stats) => stats.categoryCorrect.dp >= 20,
        unlocked: false
    },
    allRounder: {
        id: 'allRounder',
        name: '全能选手',
        description: '在所有类别都答对至少5题',
        icon: '🌟',
        condition: (stats) => {
            const cats = ['sorts', 'search', 'graphs', 'trees', 'dp', 'backtracking', 'bitmanipulation', 'strings'];
            return cats.every(cat => (stats.categoryCorrect[cat] || 0) >= 5);
        },
        unlocked: false
    },
    highScorer: {
        id: 'highScorer',
        name: '高分达人',
        description: '单局得分超过500分',
        icon: '🏆',
        condition: (stats, session) => session.score >= 500,
        unlocked: false
    },
    scoreMaster: {
        id: 'scoreMaster',
        name: '分数收割者',
        description: '单局得分超过1000分',
        icon: '💰',
        condition: (stats, session) => session.score >= 1000,
        unlocked: false
    },
    persistent: {
        id: 'persistent',
        name: '持之以恒',
        description: '累计游玩时间超过1小时',
        icon: '⏰',
        condition: (stats) => stats.totalPlayTime >= 3600,
        unlocked: false
    },
    dailyPlayer: {
        id: 'dailyPlayer',
        name: '每日玩家',
        description: '连续3天登录游戏',
        icon: '📅',
        condition: (stats) => stats.consecutiveDays >= 3,
        unlocked: false
    },
    streakKeeper: {
        id: 'streakKeeper',
        name: '连胜保持者',
        description: '累计获得100连击',
        icon: '🎯',
        condition: (stats) => stats.totalCombo >= 100,
        unlocked: false
    }
};

class AchievementManager {
    constructor() {
        this.achievements = this.loadAchievements();
        this.stats = this.loadStats();
        this.newUnlocks = [];
    }

    loadAchievements() {
        try {
            const saved = localStorage.getItem('algorithmGameAchievements');
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (e) {}
        return {};
    }

    saveAchievements() {
        try {
            localStorage.setItem('algorithmGameAchievements', JSON.stringify(this.achievements));
        } catch (e) {}
    }

    loadStats() {
        try {
            const saved = localStorage.getItem('algorithmGameStats');
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (e) {}
        return this.getDefaultStats();
    }

    getDefaultStats() {
        return {
            totalAnswered: 0,
            totalCorrect: 0,
            totalPlayTime: 0,
            maxCombo: 0,
            totalCombo: 0,
            categoryCorrect: {
                sorts: 0,
                search: 0,
                graphs: 0,
                trees: 0,
                dp: 0,
                backtracking: 0,
                bitmanipulation: 0,
                strings: 0
            },
            consecutiveDays: 0,
            lastPlayDate: null,
            gamesPlayed: 0
        };
    }

    saveStats() {
        try {
            localStorage.setItem('algorithmGameStats', JSON.stringify(this.stats));
        } catch (e) {}
    }

    updateStats(sessionStats) {
        this.stats.totalAnswered += sessionStats.answered;
        this.stats.totalCorrect += sessionStats.correct;
        this.stats.totalPlayTime += sessionStats.playTime;
        this.stats.gamesPlayed++;
        
        if (sessionStats.maxCombo > this.stats.maxCombo) {
            this.stats.maxCombo = sessionStats.maxCombo;
        }
        this.stats.totalCombo += sessionStats.combo;

        if (sessionStats.category) {
            const cat = sessionStats.category;
            if (!this.stats.categoryCorrect[cat]) {
                this.stats.categoryCorrect[cat] = 0;
            }
            this.stats.categoryCorrect[cat] += sessionStats.correct;
        }

        this.updateConsecutiveDays();
        this.saveStats();
        
        return this.checkAchievements(sessionStats);
    }

    updateConsecutiveDays() {
        const today = new Date().toDateString();
        const lastDate = this.stats.lastPlayDate;
        
        if (lastDate) {
            const last = new Date(lastDate);
            const diff = Math.floor((new Date() - last) / (1000 * 60 * 60 * 24));
            
            if (diff === 1) {
                this.stats.consecutiveDays++;
            } else if (diff > 1) {
                this.stats.consecutiveDays = 1;
            }
        } else {
            this.stats.consecutiveDays = 1;
        }
        
        this.stats.lastPlayDate = today;
    }

    checkAchievements(sessionStats, difficulty = 'normal') {
        this.newUnlocks = [];
        
        for (const [key, achievement] of Object.entries(ACHIEVEMENTS)) {
            if (this.achievements[key]) continue;
            
            if (achievement.condition(this.stats, sessionStats, difficulty)) {
                this.achievements[key] = {
                    unlocked: true,
                    unlockedAt: new Date().toISOString()
                };
                this.newUnlocks.push(achievement);
            }
        }
        
        if (this.newUnlocks.length > 0) {
            this.saveAchievements();
        }
        
        return this.newUnlocks;
    }

    getUnlockedAchievements() {
        return Object.keys(this.achievements).filter(key => this.achievements[key].unlocked);
    }

    getLockedAchievements() {
        return Object.keys(ACHIEVEMENTS).filter(key => !this.achievements[key]);
    }

    getAchievementProgress(achievementId) {
        const achievement = ACHIEVEMENTS[achievementId];
        if (!achievement) return null;
        
        const isUnlocked = this.achievements[achievementId]?.unlocked;
        
        return {
            ...achievement,
            unlocked: isUnlocked,
            progress: isUnlocked ? 100 : this.calculateProgress(achievement)
        };
    }

    calculateProgress(achievement) {
        // 根据不同类型的成就计算进度
        if (achievement.id.includes('Specialist')) {
            const cat = achievement.id.replace('Specialist', '').toLowerCase();
            const correct = this.stats.categoryCorrect[cat] || 0;
            return Math.min(100, (correct / 20) * 100);
        }
        
        switch (achievement.id) {
            case 'quickLearner':
                return Math.min(100, (this.stats.totalCorrect / 10) * 100);
            case 'masterStudent':
                return Math.min(100, (this.stats.totalCorrect / 50) * 100);
            case 'algorithmExpert':
                return Math.min(100, (this.stats.totalCorrect / 100) * 100);
            case 'comboKing':
                return Math.min(100, (this.stats.maxCombo / 20) * 100);
            case 'persistent':
                return Math.min(100, (this.stats.totalPlayTime / 3600) * 100);
            case 'streakKeeper':
                return Math.min(100, (this.stats.totalCombo / 100) * 100);
            default:
                return 0;
        }
    }

    getStats() {
        return {
            ...this.stats,
            accuracy: this.stats.totalAnswered > 0 
                ? Math.round((this.stats.totalCorrect / this.stats.totalAnswered) * 100) 
                : 0,
            unlockedCount: this.getUnlockedAchievements().length,
            totalAchievements: Object.keys(ACHIEVEMENTS).length
        };
    }

    reset() {
        this.achievements = {};
        this.stats = this.getDefaultStats();
        this.saveAchievements();
        this.saveStats();
    }
}

window.ACHIEVEMENTS = ACHIEVEMENTS;
window.AchievementManager = AchievementManager;
