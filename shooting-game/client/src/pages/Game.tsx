import { useEffect, useRef, useState } from 'react';

interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  velocityX: number;
  velocityY: number;
  color: string;
}

interface Bullet {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  color: string;
}

interface Enemy {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  health: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameRunning, setGameRunning] = useState(false);
  const [gamePaused, setGamePaused] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [showStartScreen, setShowStartScreen] = useState(true);

  const gameStateRef = useRef({
    gameRunning: false,
    gamePaused: false,
    score: 0,
    lives: 3,
    level: 1,
    waveCount: 0,
    keys: {} as Record<string, boolean>,
    player: {
      x: 400,
      y: 550,
      width: 40,
      height: 40,
      speed: 5,
      velocityX: 0,
      velocityY: 0,
      color: '#00ff00',
    } as Player,
    bullets: [] as Bullet[],
    enemies: [] as Enemy[],
    particles: [] as Particle[],
    fireTimer: 0,
    spawnTimer: 0,
    backgroundImage: null as HTMLImageElement | null,
    spaceshipImage: null as HTMLImageElement | null,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 800;
    canvas.height = 600;

    // Load background image
    const bgImg = new Image();
    bgImg.crossOrigin = 'anonymous';
    bgImg.src = '/manus-storage/space-bg_52a5a49a.jpg';
    bgImg.onload = () => {
      gameStateRef.current.backgroundImage = bgImg;
    };

    // Load spaceship image
    const shipImg = new Image();
    shipImg.crossOrigin = 'anonymous';
    shipImg.src = '/manus-storage/spaceship_6a510942.jpg';
    shipImg.onload = () => {
      gameStateRef.current.spaceshipImage = shipImg;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      gameStateRef.current.keys[e.key.toLowerCase()] = true;

      if (e.key === ' ') {
        e.preventDefault();
        setGamePaused((prev) => !prev);
        gameStateRef.current.gamePaused = !gameStateRef.current.gamePaused;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      gameStateRef.current.keys[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const checkCollision = (rect1: any, rect2: any) => {
      return (
        rect1.x - rect1.width / 2 < rect2.x + rect2.width / 2 &&
        rect1.x + rect1.width / 2 > rect2.x - rect2.width / 2 &&
        rect1.y - rect1.height / 2 < rect2.y + rect2.height / 2 &&
        rect1.y + rect1.height / 2 > rect2.y - rect2.height / 2
      );
    };

    const createExplosion = (x: number, y: number) => {
      for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10;
        const velocity = 3 + Math.random() * 3;
        gameStateRef.current.particles.push({
          x,
          y,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity,
          life: 30,
          maxLife: 30,
          color: '#ff6600',
        });
      }
    };

    const updateParticles = () => {
      gameStateRef.current.particles = gameStateRef.current.particles.filter((p) => p.life > 0);
      gameStateRef.current.particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.1;
        p.life--;
      });
    };

    const drawParticles = () => {
      gameStateRef.current.particles.forEach((p) => {
        const alpha = p.life / p.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });
    };

    const drawBackground = () => {
      if (gameStateRef.current.backgroundImage) {
        ctx.drawImage(gameStateRef.current.backgroundImage, 0, 0, canvas.width, canvas.height);
      } else {
        ctx.fillStyle = 'rgba(15, 52, 96, 0.3)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Grid overlay
      ctx.strokeStyle = 'rgba(0, 255, 0, 0.05)';
      ctx.lineWidth = 1;
      for (let i = 0; i < canvas.width; i += 50) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
      }
      for (let i = 0; i < canvas.height; i += 50) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
      }
    };

    const drawPlayer = () => {
      const player = gameStateRef.current.player;
      
      if (gameStateRef.current.spaceshipImage) {
        // Draw spaceship image
        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.drawImage(
          gameStateRef.current.spaceshipImage,
          -player.width / 2,
          -player.height / 2,
          player.width,
          player.height
        );
        ctx.restore();
      } else {
        // Fallback to triangle if image not loaded
        ctx.fillStyle = player.color;
        ctx.beginPath();
        ctx.moveTo(player.x, player.y - player.height / 2);
        ctx.lineTo(player.x - player.width / 2, player.y + player.height / 2);
        ctx.lineTo(player.x + player.width / 2, player.y + player.height / 2);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };

    const drawBullets = () => {
      gameStateRef.current.bullets.forEach((bullet) => {
        ctx.fillStyle = bullet.color;
        ctx.fillRect(bullet.x - bullet.width / 2, bullet.y - bullet.height / 2, bullet.width, bullet.height);

        ctx.shadowColor = '#ffff00';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = '#ffff00';
        ctx.lineWidth = 1;
        ctx.strokeRect(bullet.x - bullet.width / 2, bullet.y - bullet.height / 2, bullet.width, bullet.height);
        ctx.shadowBlur = 0;
      });
    };

    const drawEnemies = () => {
      gameStateRef.current.enemies.forEach((enemy) => {
        ctx.fillStyle = enemy.color;
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, enemy.width / 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowColor = '#ff0000';
        ctx.shadowBlur = 15;
        ctx.strokeStyle = '#ff0000';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.shadowBlur = 0;
      });
    };

    const draw = () => {
      drawBackground();
      drawPlayer();
      drawBullets();
      drawEnemies();
      drawParticles();

      if (gameStateRef.current.gamePaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#00ff00';
        ctx.font = 'bold 40px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = '#00ff00';
        ctx.shadowBlur = 10;
        ctx.fillText('PAUSA', canvas.width / 2, canvas.height / 2);
        ctx.shadowBlur = 0;
      }
    };

    const handleInput = () => {
      const player = gameStateRef.current.player;
      player.velocityX = 0;
      player.velocityY = 0;

      if (gameStateRef.current.keys['w']) player.velocityY = -player.speed;
      if (gameStateRef.current.keys['s']) player.velocityY = player.speed;
      if (gameStateRef.current.keys['a']) player.velocityX = -player.speed;
      if (gameStateRef.current.keys['d']) player.velocityX = player.speed;
    };

    const updatePlayer = () => {
      const player = gameStateRef.current.player;
      player.x += player.velocityX;
      player.y += player.velocityY;

      if (player.x - player.width / 2 < 0) player.x = player.width / 2;
      if (player.x + player.width / 2 > canvas.width) player.x = canvas.width - player.width / 2;
      if (player.y - player.height / 2 < 0) player.y = player.height / 2;
      if (player.y + player.height / 2 > canvas.height) player.y = canvas.height - player.height / 2;
    };

    const autoFire = () => {
      gameStateRef.current.fireTimer++;
      if (gameStateRef.current.fireTimer > 10) {
        const player = gameStateRef.current.player;
        gameStateRef.current.bullets.push({
          x: player.x,
          y: player.y,
          width: 5,
          height: 15,
          speed: 7,
          color: '#ffff00',
        });
        gameStateRef.current.fireTimer = 0;
      }
    };

    const updateBullets = () => {
      for (let i = gameStateRef.current.bullets.length - 1; i >= 0; i--) {
        gameStateRef.current.bullets[i].y -= gameStateRef.current.bullets[i].speed;
        if (gameStateRef.current.bullets[i].y < -10) {
          gameStateRef.current.bullets.splice(i, 1);
        }
      }
    };

    const spawnEnemies = () => {
      gameStateRef.current.spawnTimer++;

      if (gameStateRef.current.score > 0 && gameStateRef.current.score % 500 === 0 && gameStateRef.current.score !== gameStateRef.current.waveCount * 500) {
        gameStateRef.current.waveCount++;
        gameStateRef.current.level = Math.floor(gameStateRef.current.score / 500) + 1;
        setLevel(gameStateRef.current.level);
      }

      const spawnRate = Math.max(20, 60 - gameStateRef.current.level * 5);
      if (gameStateRef.current.spawnTimer > spawnRate) {
        const x = Math.random() * (canvas.width - 50) + 25;
        gameStateRef.current.enemies.push({
          x,
          y: -25,
          width: 25,
          height: 25,
          speed: 2 + gameStateRef.current.level * 0.5,
          health: 1,
          color: '#ff0000',
        });
        gameStateRef.current.spawnTimer = 0;
      }
    };

    const updateEnemies = () => {
      gameStateRef.current.enemies.forEach((e) => {
        e.y += e.speed;
      });

      gameStateRef.current.enemies = gameStateRef.current.enemies.filter((e) => e.y < canvas.height + 50);
    };

    const updateCollisions = () => {
      for (let i = gameStateRef.current.bullets.length - 1; i >= 0; i--) {
        for (let j = gameStateRef.current.enemies.length - 1; j >= 0; j--) {
          if (checkCollision(gameStateRef.current.bullets[i], gameStateRef.current.enemies[j])) {
            createExplosion(gameStateRef.current.enemies[j].x, gameStateRef.current.enemies[j].y);
            gameStateRef.current.bullets.splice(i, 1);
            gameStateRef.current.enemies.splice(j, 1);
            gameStateRef.current.score += 10 * gameStateRef.current.level;
            setScore(gameStateRef.current.score);
            break;
          }
        }
      }

      gameStateRef.current.enemies.forEach((enemy, index) => {
        if (checkCollision(gameStateRef.current.player, enemy)) {
          createExplosion(gameStateRef.current.player.x, gameStateRef.current.player.y);
          gameStateRef.current.enemies.splice(index, 1);
          gameStateRef.current.lives--;
          setLives(gameStateRef.current.lives);
        }
      });
    };

    const update = () => {
      if (!gameStateRef.current.gameRunning || gameStateRef.current.gamePaused) return;

      handleInput();
      updatePlayer();
      autoFire();
      updateBullets();
      updateEnemies();
      updateParticles();
      updateCollisions();
      spawnEnemies();

      if (gameStateRef.current.lives <= 0) {
        gameStateRef.current.gameRunning = false;
        setGameRunning(false);
        setGameOver(true);
      }
    };

    const gameLoop = () => {
      update();
      draw();
      requestAnimationFrame(gameLoop);
    };

    gameLoop();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const startGame = () => {
    setShowStartScreen(false);
    setGameRunning(true);
    setGamePaused(false);
    setScore(0);
    setLives(3);
    setLevel(1);
    setGameOver(false);

    gameStateRef.current.gameRunning = true;
    gameStateRef.current.gamePaused = false;
    gameStateRef.current.score = 0;
    gameStateRef.current.lives = 3;
    gameStateRef.current.level = 1;
    gameStateRef.current.waveCount = 0;
    gameStateRef.current.bullets = [];
    gameStateRef.current.enemies = [];
    gameStateRef.current.particles = [];
    gameStateRef.current.player.x = 400;
    gameStateRef.current.player.y = 550;
  };

  const restartGame = () => {
    setShowStartScreen(true);
    setGameRunning(false);
    setGameOver(false);
    setScore(0);
    setLives(3);
    setLevel(1);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 to-slate-950">
      <div className="relative w-[800px] h-[600px] bg-blue-900 border-4 border-red-500 shadow-2xl shadow-red-500/50">
        <canvas
          ref={canvasRef}
          className="block w-full h-full cursor-crosshair"
          style={{ background: 'linear-gradient(to bottom, #0a1929, #0f3460)' }}
        />

        {/* HUD */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex justify-between text-green-400 font-bold text-lg drop-shadow-lg z-50">
          <div className="bg-black/50 px-4 py-2 border-2 border-green-400 rounded">Puntuación: {score}</div>
          <div className="bg-black/50 px-4 py-2 border-2 border-green-400 rounded">Vidas: {lives}</div>
          <div className="bg-black/50 px-4 py-2 border-2 border-green-400 rounded">Nivel: {level}</div>
        </div>

        {/* Start Screen */}
        {showStartScreen && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/90 backdrop-blur-sm z-40">
            <div className="text-center text-green-400 drop-shadow-lg">
              <h1 className="text-5xl font-bold mb-8 uppercase tracking-wider">🎮 Juego de Disparos</h1>
              <p className="text-lg mb-6">Controles:</p>
              <ul className="text-base mb-8 space-y-2">
                <li>
                  <strong>W</strong> - Arriba
                </li>
                <li>
                  <strong>A</strong> - Izquierda
                </li>
                <li>
                  <strong>S</strong> - Abajo
                </li>
                <li>
                  <strong>D</strong> - Derecha
                </li>
                <li>
                  <strong>Disparo Automático</strong> - Siempre activo
                </li>
              </ul>
              <button
                onClick={startGame}
                className="px-10 py-4 text-2xl font-bold bg-red-500 text-white rounded hover:bg-red-600 hover:shadow-lg hover:shadow-red-500/50 transition-all active:scale-95 uppercase"
              >
                Comenzar Juego
              </button>
            </div>
          </div>
        )}

        {/* Game Over Screen */}
        {gameOver && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/90 backdrop-blur-sm z-40">
            <div className="text-center text-green-400 drop-shadow-lg">
              <h1 className="text-5xl font-bold mb-8 uppercase tracking-wider">Game Over</h1>
              <p className="text-2xl mb-4">Puntuación Final: {score}</p>
              <p className="text-2xl mb-8">Nivel Alcanzado: {level}</p>
              <button
                onClick={restartGame}
                className="px-10 py-4 text-2xl font-bold bg-red-500 text-white rounded hover:bg-red-600 hover:shadow-lg hover:shadow-red-500/50 transition-all active:scale-95 uppercase"
              >
                Volver al Inicio
              </button>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 text-green-400 text-xs drop-shadow-lg opacity-70 z-50">
          <p>Presiona ESPACIO para pausar</p>
        </div>
      </div>
    </div>
  );
}
