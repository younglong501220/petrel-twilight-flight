import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import confetti from 'canvas-confetti';
import { soundEngine } from '../services/soundEngine';
import { PORCO_QUOTES, getRankTitle, FlightRecord } from '../data/quotes';
import { 
  PilotProfile, 
  loadPilotProfile, 
  savePilotProfile, 
  addExpAndCoins, 
  calculateExpGain 
} from '../data/skills';
import { 
  WeatherType, 
  WEATHER_PRESETS, 
  WEATHER_CYCLE 
} from '../data/weather';
import { PorcoAvatar } from './PorcoAvatar';
import { 
  Volume2, 
  VolumeX, 
  RotateCcw, 
  Pause, 
  Play, 
  Trophy, 
  Share2, 
  Compass, 
  Gauge, 
  Coins, 
  Award,
  BookOpen,
  Info,
  Heart,
  CloudSun,
  Shield,
  RotateCw,
  Sparkles,
  Zap
} from 'lucide-react';

interface FlightGameProps {
  onOpenLog: () => void;
  onOpenAbout: () => void;
  onOpenSkills: () => void;
  pilotProfile: PilotProfile;
  onProfileUpdate: (updated: PilotProfile) => void;
}

export const FlightGame: React.FC<FlightGameProps> = ({ 
  onOpenLog, 
  onOpenAbout, 
  onOpenSkills,
  pilotProfile,
  onProfileUpdate
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Game state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(soundEngine.getMuted());
  
  // Health System
  const maxHealth = 100 + (pilotProfile.skills.hullArmor * 25);
  const [health, setHealth] = useState<number>(maxHealth);
  const [isInvulnerable, setIsInvulnerable] = useState<boolean>(false);
  const [damageFlash, setDamageFlash] = useState<boolean>(false);

  // Evasion Skill (Barrel Roll)
  const [rollCooldown, setRollCooldown] = useState<number>(0);
  const [isRolling, setIsRolling] = useState<boolean>(false);

  // Dynamic Weather
  const [currentWeather, setCurrentWeather] = useState<WeatherType>('sunset');
  const [weatherNotice, setWeatherNotice] = useState<string | null>(null);

  // Level Up Alert
  const [levelUpAlert, setLevelUpAlert] = useState<number | null>(null);

  // Telemetry state
  const [distance, setDistance] = useState<number>(0);
  const [bounties, setBounties] = useState<number>(0);
  const [bestDistance, setBestDistance] = useState<number>(() => {
    return parseInt(localStorage.getItem('porco_best_distance') || '0', 10);
  });
  const [speedKnots, setSpeedKnots] = useState<number>(140);
  const [altitude, setAltitude] = useState<number>(1200);

  // Dialogue & Share
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState<number>(0);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  // Mutable Game Loop State
  const gameStateRef = useRef({
    isPlaying: false,
    isPaused: false,
    isGameOver: false,
    isThrusting: false,
    verticalVelocity: 0,
    flightDistance: 0,
    bountiesCollected: 0,
    health: maxHealth,
    maxHealth: maxHealth,
    invulnerableTimer: 0,
    rollTimer: 0,
    rollCooldownTimer: 0,
    gameSpeed: 10.0,
    spawnTimer: 0,
    cloudTimer: 0,
    weatherTimer: 0,
    weatherIndex: 0,
    freeCoins: [] as Array<{
      mesh: THREE.Mesh;
      x: number;
      y: number;
      collected: boolean;
    }>,
    repairKits: [] as Array<{
      mesh: THREE.Group;
      x: number;
      y: number;
      collected: boolean;
    }>,
  });

  // Keep maxHealth synced with skills
  useEffect(() => {
    const updatedMax = 100 + (pilotProfile.skills.hullArmor * 25);
    gameStateRef.current.maxHealth = updatedMax;
  }, [pilotProfile.skills.hullArmor]);

  const threeRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    planeGroup: THREE.Group;
    propellerMesh: THREE.Group;
    pilotScarfMesh?: THREE.Mesh;
    sunMesh: THREE.Mesh;
    sunRingMesh: THREE.Mesh;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.DirectionalLight;
    seaMesh: THREE.Mesh;
    seaGeometry: THREE.PlaneGeometry;
    originalSeaVertices: Float32Array;
    obstacles: Array<{
      bottomMesh: THREE.Mesh;
      topMesh: THREE.Mesh;
      coinMesh?: THREE.Mesh;
      x: number;
      radius: number;
      bottomTopY: number;
      topBottomY: number;
      passed: boolean;
      coinCollected?: boolean;
    }>;
    particles: THREE.Points;
    clouds: Array<{ mesh: THREE.Group; speed: number }>;
    cloudMaterial: THREE.MeshBasicMaterial;
    clock: THREE.Clock;
    animId: number | null;
  } | null>(null);

  // Constant parameters
  const PLANE_X = -6;
  const SEA_LEVEL = -7.0;
  const CEILING_LEVEL = 8.5;
  const BASE_GRAVITY = 21.0;
  const BASE_THRUST = 30.0;
  const MAX_UP_SPEED = 10.5;
  const MAX_DOWN_SPEED = -12.0;

  // Toggle Mute
  const handleToggleMute = useCallback(() => {
    const next = soundEngine.toggleMute();
    setIsMuted(next);
  }, []);

  // Toggle Pause
  const handleTogglePause = useCallback(() => {
    if (!gameStateRef.current.isPlaying || gameStateRef.current.isGameOver) return;
    const nextPaused = !gameStateRef.current.isPaused;
    gameStateRef.current.isPaused = nextPaused;
    setIsPaused(nextPaused);
    if (nextPaused) {
      soundEngine.stopEngine();
    } else {
      soundEngine.startEngine();
    }
  }, []);

  // Execute Active Barrel Roll
  const triggerBarrelRoll = useCallback(() => {
    if (!gameStateRef.current.isPlaying || gameStateRef.current.isGameOver || gameStateRef.current.isPaused) return;
    if (pilotProfile.skills.barrelRoll < 1) return;
    if (gameStateRef.current.rollCooldownTimer > 0) return;

    gameStateRef.current.rollTimer = 0.85; // 0.85s rolling evasion
    gameStateRef.current.rollCooldownTimer = 8.0; // 8s cooldown
    gameStateRef.current.invulnerableTimer = Math.max(gameStateRef.current.invulnerableTimer, 0.9);
    
    setIsRolling(true);
    setRollCooldown(8);
    soundEngine.playRollSound();
  }, [pilotProfile.skills.barrelRoll]);

  // Weather Transition Function
  const applyWeather = useCallback((targetType: WeatherType) => {
    if (!threeRef.current) return;
    const { scene, sunMesh, sunRingMesh, sunLight, hemiLight, seaMesh, clouds, cloudMaterial, particles } = threeRef.current;
    const preset = WEATHER_PRESETS[targetType];

    setCurrentWeather(targetType);
    setWeatherNotice(`${preset.name} · ${preset.subName}`);
    setTimeout(() => setWeatherNotice(null), 3500);

    // Dynamic sky & fog adjustment
    scene.background = new THREE.Color(preset.skyColor);
    if (scene.fog) {
      (scene.fog as THREE.FogExp2).color.set(preset.skyColor);
      (scene.fog as THREE.FogExp2).density = preset.fogDensity;
    }

    // Sunlight adjustment
    sunLight.color.set(preset.sunColor);
    sunLight.intensity = preset.sunIntensity;
    sunLight.position.set(...preset.sunPosition);

    sunMesh.position.set(38, preset.sunPosition[1] - 4, -60);
    sunRingMesh.position.set(38, preset.sunPosition[1] - 4, -60.1);

    // Sea material adjustment
    const seaMat = seaMesh.material as THREE.MeshStandardMaterial;
    seaMat.color.set(preset.seaColor);
    seaMat.roughness = preset.seaRoughness;
    seaMat.metalness = preset.seaMetalness;

    // Cloud colors
    cloudMaterial.color.set(preset.cloudsColor);
    cloudMaterial.opacity = preset.cloudsOpacity;

    // Particles color
    const pMat = particles.material as THREE.PointsMaterial;
    pMat.color.set(preset.particleColor);
  }, []);

  // Save flight log & calculate EXP gain
  const saveFlightLog = useCallback((dist: number, coins: number) => {
    const finalDist = Math.floor(dist);
    const newRecord: FlightRecord = {
      id: Date.now().toString(),
      distance: finalDist,
      bounties: coins,
      date: new Date().toLocaleDateString('zh-TW', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      title: getRankTitle(finalDist).title,
    };

    try {
      const existing = JSON.parse(localStorage.getItem('porco_flight_logs') || '[]');
      const updated = [newRecord, ...existing].slice(0, 10);
      localStorage.setItem('porco_flight_logs', JSON.stringify(updated));

      const prevBest = parseInt(localStorage.getItem('porco_best_distance') || '0', 10);
      if (finalDist > prevBest) {
        localStorage.setItem('porco_best_distance', finalDist.toString());
        setBestDistance(finalDist);
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#d31c1c', '#ffdd55', '#ffffff', '#228833'],
        });
      }
    } catch {}

    // Calculate EXP gain
    const expGained = calculateExpGain(finalDist, coins);
    const currentProf = loadPilotProfile();
    const { profile: updatedProf, leveledUp, levelsGained } = addExpAndCoins(currentProf, expGained, coins);
    onProfileUpdate(updatedProf);

    if (leveledUp) {
      soundEngine.playLevelUpSound();
      setLevelUpAlert(updatedProf.level);
      setTimeout(() => setLevelUpAlert(null), 4000);
    }
  }, [onProfileUpdate]);

  // Trigger Game Over
  const handleGameOver = useCallback(() => {
    if (gameStateRef.current.isGameOver) return;
    gameStateRef.current.isGameOver = true;
    gameStateRef.current.isThrusting = false;
    soundEngine.playCrashSound();
    soundEngine.stopEngine();

    const finalDist = gameStateRef.current.flightDistance;
    const finalCoins = gameStateRef.current.bountiesCollected;
    saveFlightLog(finalDist, finalCoins);

    // Pick random quote
    const randQuoteIdx = Math.floor(Math.random() * PORCO_QUOTES.length);
    setCurrentQuoteIndex(randQuoteIdx);
    setIsGameOver(true);
  }, [saveFlightLog]);

  // Restart game
  const handleRestart = useCallback(() => {
    if (!threeRef.current) return;
    const { scene, planeGroup, obstacles } = threeRef.current;

    // Clean existing obstacles
    for (const obs of obstacles) {
      scene.remove(obs.bottomMesh);
      scene.remove(obs.topMesh);
      obs.bottomMesh.geometry.dispose();
      obs.topMesh.geometry.dispose();
      if (obs.coinMesh) {
        scene.remove(obs.coinMesh);
        obs.coinMesh.geometry.dispose();
      }
    }
    threeRef.current.obstacles = [];

    // Clean floating free coins & repair kits
    for (const fc of gameStateRef.current.freeCoins) {
      scene.remove(fc.mesh);
      fc.mesh.geometry.dispose();
    }
    gameStateRef.current.freeCoins = [];

    for (const rk of gameStateRef.current.repairKits) {
      scene.remove(rk.mesh);
    }
    gameStateRef.current.repairKits = [];

    // Calculate dynamic HP based on Pilot Armor skill
    const currentProf = loadPilotProfile();
    const currentMaxHp = 100 + (currentProf.skills.hullArmor * 25);

    // Reset physics & values
    planeGroup.position.set(PLANE_X, 0, 0);
    planeGroup.rotation.set(0, 0, 0);

    gameStateRef.current = {
      isPlaying: true,
      isPaused: false,
      isGameOver: false,
      isThrusting: false,
      verticalVelocity: 0,
      flightDistance: 0,
      bountiesCollected: 0,
      health: currentMaxHp,
      maxHealth: currentMaxHp,
      invulnerableTimer: 0,
      rollTimer: 0,
      rollCooldownTimer: 0,
      gameSpeed: 10.0,
      spawnTimer: 0,
      cloudTimer: 0,
      weatherTimer: 0,
      weatherIndex: 0,
      freeCoins: [],
      repairKits: [],
    };

    setHealth(currentMaxHp);
    setIsInvulnerable(false);
    setIsRolling(false);
    setRollCooldown(0);
    setDistance(0);
    setBounties(0);
    setSpeedKnots(140);
    setAltitude(1200);
    setIsGameOver(false);
    setIsPaused(false);
    setIsPlaying(true);
    setCopiedShare(false);

    applyWeather('sunset');

    soundEngine.playTakeoffSound();
    soundEngine.startEngine();
  }, [PLANE_X, applyWeather]);

  // Share Score Handler
  const handleShareScore = useCallback(() => {
    const finalDist = Math.floor(gameStateRef.current.flightDistance);
    const rank = getRankTitle(finalDist);
    const shareText = `【紅豬：亞德里海的黃昏飛行】\n我駕駛著薩伏亞 S.21 飛行艇在黃昏峽谷中巡航了 ${finalDist} 浬，斬獲了 ${gameStateRef.current.bountiesCollected} 枚懸賞金幣！\n榮獲頭銜：『${rank.title}』\n「不能飛的豬，就只是普通的豬而已。」快來挑戰吧！`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText).then(() => {
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2500);
      });
    }
  }, []);

  // Initialize Three.js scene
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    const initialPreset = WEATHER_PRESETS.sunset;
    scene.background = new THREE.Color(initialPreset.skyColor);
    scene.fog = new THREE.FogExp2(initialPreset.skyColor, initialPreset.fogDensity);

    // 2. Camera (2.5D perspective with slight dynamic depth)
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 1000);
    camera.position.set(0, 1.6, 22.5);
    camera.lookAt(0, 0.2, 0);

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 4. Lighting System
    const hemiLight = new THREE.HemisphereLight(0xffbe88, 0x223548, 0.75);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(initialPreset.sunColor, initialPreset.sunIntensity);
    sunLight.position.set(...initialPreset.sunPosition);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xff5522, 0.8);
    rimLight.position.set(-18, -4, -8);
    scene.add(rimLight);

    // 5. Sun / Moon Disk
    const sunGeom = new THREE.CircleGeometry(7.5, 32);
    const sunMat = new THREE.MeshBasicMaterial({
      color: 0xfff4d0,
      transparent: true,
      opacity: 0.75,
    });
    const sunMesh = new THREE.Mesh(sunGeom, sunMat);
    sunMesh.position.set(38, 8, -60);
    scene.add(sunMesh);

    const sunRingGeom = new THREE.RingGeometry(7.5, 13.5, 32);
    const sunRingMat = new THREE.MeshBasicMaterial({
      color: 0xffaa44,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    const sunRingMesh = new THREE.Mesh(sunRingGeom, sunRingMat);
    sunRingMesh.position.set(38, 8, -60.1);
    scene.add(sunRingMesh);

    // 6. Sea Surface
    const seaGeo = new THREE.PlaneGeometry(160, 90, 48, 36);
    const posAttribute = seaGeo.attributes.position;
    const originalSeaVertices = new Float32Array(posAttribute.array);

    const seaMat = new THREE.MeshStandardMaterial({
      color: initialPreset.seaColor,
      roughness: initialPreset.seaRoughness,
      metalness: initialPreset.seaMetalness,
      flatShading: true,
    });
    const seaMesh = new THREE.Mesh(seaGeo, seaMat);
    seaMesh.rotation.x = -Math.PI / 2;
    seaMesh.position.y = SEA_LEVEL;
    scene.add(seaMesh);

    // 7. Savoia S.21 Seaplane Model Creation
    const planeGroup = new THREE.Group();

    // Materials
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xc91a1a,
      roughness: 0.32,
      metalness: 0.25,
    });
    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xf6f3ea,
      roughness: 0.4,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0x444444,
      roughness: 0.2,
      metalness: 0.85,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xca8a30,
      roughness: 0.45,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x111e28,
      roughness: 0.1,
      metalness: 0.7,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf8a5b8, // Rosy pig snout & face
      roughness: 0.5,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x3d2314, // Rich vintage leather flight helmet
      roughness: 0.65,
    });
    const earInnerMat = new THREE.MeshStandardMaterial({
      color: 0xf06292,
      roughness: 0.6,
    });
    const mustacheMat = new THREE.MeshStandardMaterial({
      color: 0x211209,
      roughness: 0.8,
    });
    const scarfMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
      side: THREE.DoubleSide,
    });

    // Hull & Belly
    const hullGeo = new THREE.CylinderGeometry(0.52, 0.26, 3.9, 16);
    hullGeo.rotateZ(-Math.PI / 2);
    const hull = new THREE.Mesh(hullGeo, redMat);
    planeGroup.add(hull);

    const bellyGeo = new THREE.CylinderGeometry(0.44, 0.22, 3.7, 16, 1, false, 0, Math.PI);
    bellyGeo.rotateZ(-Math.PI / 2);
    bellyGeo.rotateX(Math.PI);
    const belly = new THREE.Mesh(bellyGeo, whiteMat);
    belly.position.set(0, -0.06, 0);
    planeGroup.add(belly);

    // Cockpit
    const windshieldGeo = new THREE.BoxGeometry(0.44, 0.38, 0.48);
    const windshield = new THREE.Mesh(windshieldGeo, glassMat);
    windshield.position.set(0.18, 0.46, 0);
    planeGroup.add(windshield);

    // Pilot: Porco Rosso (High-detail 3D Figure)
    const pilotGroup = new THREE.Group();

    // 1. Aviator cap head
    const headGeo = new THREE.SphereGeometry(0.24, 14, 14);
    const head = new THREE.Mesh(headGeo, capMat);
    head.position.set(0, 0.1, 0);
    pilotGroup.add(head);

    // 2. Leather helmet earflaps
    const flapGeo = new THREE.BoxGeometry(0.08, 0.2, 0.06);
    const leftFlap = new THREE.Mesh(flapGeo, capMat);
    leftFlap.position.set(0, 0.02, 0.22);
    const rightFlap = leftFlap.clone();
    rightFlap.position.set(0, 0.02, -0.22);
    pilotGroup.add(leftFlap);
    pilotGroup.add(rightFlap);

    // 3. Pig Ears poking through cap
    const earGeo = new THREE.ConeGeometry(0.09, 0.18, 6);
    const leftEar = new THREE.Mesh(earGeo, skinMat);
    leftEar.position.set(-0.06, 0.28, 0.16);
    leftEar.rotation.z = -0.4;
    leftEar.rotation.x = 0.5;
    const rightEar = leftEar.clone();
    rightEar.position.set(-0.06, 0.28, -0.16);
    rightEar.rotation.x = -0.5;
    pilotGroup.add(leftEar);
    pilotGroup.add(rightEar);

    // Ear inner pink
    const innerEarGeo = new THREE.ConeGeometry(0.05, 0.13, 6);
    const leftInnerEar = new THREE.Mesh(innerEarGeo, earInnerMat);
    leftInnerEar.position.set(-0.05, 0.28, 0.15);
    leftInnerEar.rotation.copy(leftEar.rotation);
    const rightInnerEar = leftInnerEar.clone();
    rightInnerEar.position.set(-0.05, 0.28, -0.15);
    rightInnerEar.rotation.copy(rightEar.rotation);
    pilotGroup.add(leftInnerEar);
    pilotGroup.add(rightInnerEar);

    // 4. Pig Snout (Porco's signature nose)
    const snoutGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.14, 14);
    snoutGeo.rotateZ(Math.PI / 2);
    const snout = new THREE.Mesh(snoutGeo, skinMat);
    snout.position.set(0.22, 0.08, 0);
    pilotGroup.add(snout);

    // Nostrils
    const nostrilGeo = new THREE.SphereGeometry(0.028, 8, 8);
    const nostrilMat = new THREE.MeshBasicMaterial({ color: 0x4a1525 });
    const leftNostril = new THREE.Mesh(nostrilGeo, nostrilMat);
    leftNostril.position.set(0.29, 0.08, 0.04);
    const rightNostril = leftNostril.clone();
    rightNostril.position.set(0.29, 0.08, -0.04);
    pilotGroup.add(leftNostril);
    pilotGroup.add(rightNostril);

    // 5. Signature Thick Handlebar Mustache
    const stacheGeo = new THREE.TorusGeometry(0.09, 0.035, 8, 12, Math.PI);
    const mustache = new THREE.Mesh(stacheGeo, mustacheMat);
    mustache.rotation.z = Math.PI / 2;
    mustache.rotation.y = -Math.PI / 2;
    mustache.position.set(0.24, 0.02, 0);
    pilotGroup.add(mustache);

    // 6. Round Brass Aviator Flight Goggles / Sunglasses
    const goggleFrameMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.85,
      roughness: 0.2,
    });
    const goggleLensMat = new THREE.MeshStandardMaterial({
      color: 0x050a10,
      metalness: 0.9,
      roughness: 0.1,
    });

    const lensGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.06, 12);
    lensGeo.rotateZ(Math.PI / 2);
    const leftLens = new THREE.Mesh(lensGeo, goggleLensMat);
    leftLens.position.set(0.18, 0.16, 0.1);
    const rightLens = leftLens.clone();
    rightLens.position.set(0.18, 0.16, -0.1);
    pilotGroup.add(leftLens);
    pilotGroup.add(rightLens);

    // Goggle frames
    const frameTorusGeo = new THREE.TorusGeometry(0.085, 0.02, 8, 16);
    frameTorusGeo.rotateY(Math.PI / 2);
    const leftFrame = new THREE.Mesh(frameTorusGeo, goggleFrameMat);
    leftFrame.position.set(0.2, 0.16, 0.1);
    const rightFrame = leftFrame.clone();
    rightFrame.position.set(0.2, 0.16, -0.1);
    pilotGroup.add(leftFrame);
    pilotGroup.add(rightFrame);

    // Goggle strap wrapping back
    const strapGeo = new THREE.BoxGeometry(0.38, 0.035, 0.44);
    const strap = new THREE.Mesh(strapGeo, capMat);
    strap.position.set(0, 0.16, 0);
    pilotGroup.add(strap);

    // 7. White Silk Aviator Scarf trailing in the wind
    const scarfGeo = new THREE.PlaneGeometry(0.9, 0.22, 6, 2);
    const pilotScarf = new THREE.Mesh(scarfGeo, scarfMat);
    pilotScarf.position.set(-0.55, 0.02, 0.05);
    pilotScarf.rotation.y = 0.15;
    pilotGroup.add(pilotScarf);

    pilotGroup.position.set(-0.15, 0.36, 0);
    planeGroup.add(pilotGroup);

    // Main Wing & Floats
    const wingGeo = new THREE.BoxGeometry(1.25, 0.1, 6.0);
    const wing = new THREE.Mesh(wingGeo, redMat);
    wing.position.set(0.22, 0.16, 0);
    planeGroup.add(wing);

    const floatGeo = new THREE.CylinderGeometry(0.13, 0.08, 1.25, 8);
    floatGeo.rotateZ(-Math.PI / 2);
    const leftFloat = new THREE.Mesh(floatGeo, redMat);
    leftFloat.position.set(0.2, -0.42, 2.75);
    const rightFloat = leftFloat.clone();
    rightFloat.position.set(0.2, -0.42, -2.75);
    planeGroup.add(leftFloat);
    planeGroup.add(rightFloat);

    const floatStrutGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.5);
    const leftFStrut = new THREE.Mesh(floatStrutGeo, chromeMat);
    leftFStrut.position.set(0.2, -0.15, 2.75);
    const rightFStrut = leftFStrut.clone();
    rightFStrut.position.set(0.2, -0.15, -2.75);
    planeGroup.add(leftFStrut);
    planeGroup.add(rightFStrut);

    // High Engine Nacelle
    const enginePodGeo = new THREE.CylinderGeometry(0.34, 0.28, 1.7, 16);
    enginePodGeo.rotateZ(-Math.PI / 2);
    const enginePod = new THREE.Mesh(enginePodGeo, redMat);
    enginePod.position.set(0.15, 1.18, 0);
    planeGroup.add(enginePod);

    // Engine Struts
    const strutGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.05);
    const strut1 = new THREE.Mesh(strutGeo, chromeMat);
    strut1.position.set(0.35, 0.66, 0.26);
    strut1.rotation.z = -0.18;
    const strut2 = strut1.clone();
    strut2.position.set(0.35, 0.66, -0.26);
    const strut3 = strut1.clone();
    strut3.position.set(-0.05, 0.66, 0.26);
    strut3.rotation.z = 0.18;
    const strut4 = strut3.clone();
    strut4.position.set(-0.05, 0.66, -0.26);
    planeGroup.add(strut1);
    planeGroup.add(strut2);
    planeGroup.add(strut3);
    planeGroup.add(strut4);

    const exhaustGeo = new THREE.BoxGeometry(0.75, 0.12, 0.72);
    const exhaust = new THREE.Mesh(exhaustGeo, chromeMat);
    exhaust.position.set(0.18, 1.28, 0);
    planeGroup.add(exhaust);

    // Propeller
    const propellerGroup = new THREE.Group();
    const propHubGeo = new THREE.SphereGeometry(0.2, 12, 12);
    const propHub = new THREE.Mesh(propHubGeo, chromeMat);
    propellerGroup.add(propHub);

    const bladeGeo = new THREE.BoxGeometry(0.04, 1.85, 0.2);
    const blades = new THREE.Mesh(bladeGeo, woodMat);
    propellerGroup.add(blades);

    propellerGroup.position.set(1.05, 1.18, 0);
    planeGroup.add(propellerGroup);

    // Tail & Italian Stripes
    const vFinGeo = new THREE.BoxGeometry(0.72, 0.95, 0.08);
    const vFin = new THREE.Mesh(vFinGeo, redMat);
    vFin.position.set(-1.65, 0.62, 0);
    vFin.rotation.z = -0.32;
    planeGroup.add(vFin);

    const stripeGeo = new THREE.BoxGeometry(0.2, 0.75, 0.09);
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x008c45 });
    const whiteStripeMat = new THREE.MeshStandardMaterial({ color: 0xf4f5f0 });
    const redStripeMat = new THREE.MeshStandardMaterial({ color: 0xcd212a });

    const greenStripe = new THREE.Mesh(stripeGeo, greenMat);
    greenStripe.position.set(-1.75, 0.58, 0);
    greenStripe.scale.set(0.3, 1, 1);
    const whiteStripe = new THREE.Mesh(stripeGeo, whiteStripeMat);
    whiteStripe.position.set(-1.68, 0.58, 0);
    whiteStripe.scale.set(0.3, 1, 1);
    const redStripe = new THREE.Mesh(stripeGeo, redStripeMat);
    redStripe.position.set(-1.61, 0.58, 0);
    redStripe.scale.set(0.3, 1, 1);

    planeGroup.add(greenStripe);
    planeGroup.add(whiteStripe);
    planeGroup.add(redStripe);

    const hFinGeo = new THREE.BoxGeometry(0.65, 0.06, 1.9);
    const hFin = new THREE.Mesh(hFinGeo, redMat);
    hFin.position.set(-1.7, 0.38, 0);
    planeGroup.add(hFin);

    planeGroup.position.set(PLANE_X, 0, 0);
    scene.add(planeGroup);

    // 8. Clouds
    const clouds: Array<{ mesh: THREE.Group; speed: number }> = [];
    const cloudMat = new THREE.MeshBasicMaterial({
      color: initialPreset.cloudsColor,
      transparent: true,
      opacity: initialPreset.cloudsOpacity,
    });

    for (let c = 0; c < 7; c++) {
      const cloudGroup = new THREE.Group();
      const puffCount = 4 + Math.floor(Math.random() * 3);
      for (let p = 0; p < puffCount; p++) {
        const puffGeom = new THREE.DodecahedronGeometry(1.2 + Math.random() * 1.5, 1);
        const puff = new THREE.Mesh(puffGeom, cloudMat);
        puff.position.set(
          (p - puffCount / 2) * 1.8,
          (Math.random() - 0.5) * 0.8,
          (Math.random() - 0.5) * 1.2
        );
        cloudGroup.add(puff);
      }
      cloudGroup.position.set(
        THREE.MathUtils.randFloat(-20, 60),
        THREE.MathUtils.randFloat(4, 15),
        THREE.MathUtils.randFloat(-40, -18)
      );
      scene.add(cloudGroup);
      clouds.push({ mesh: cloudGroup, speed: THREE.MathUtils.randFloat(1.2, 3.5) });
    }

    // 9. Particle System
    const particleCount = 60;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = PLANE_X - 100;
      particlePositions[i * 3 + 1] = 0;
      particlePositions[i * 3 + 2] = 0;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    
    const particleMat = new THREE.PointsMaterial({
      color: initialPreset.particleColor,
      size: 0.28,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const clock = new THREE.Clock();
    threeRef.current = {
      scene,
      camera,
      renderer,
      planeGroup,
      propellerMesh: propellerGroup,
      pilotScarfMesh: pilotScarf,
      sunMesh,
      sunRingMesh,
      sunLight,
      hemiLight,
      rimLight,
      seaMesh,
      seaGeometry: seaGeo,
      originalSeaVertices,
      obstacles: [],
      particles,
      clouds,
      cloudMaterial: cloudMat,
      clock,
      animId: null,
    };

    const handleResize = () => {
      if (!containerRef.current || !threeRef.current) return;
      const w = containerRef.current.clientWidth || window.innerWidth;
      const h = containerRef.current.clientHeight || window.innerHeight;
      threeRef.current.camera.aspect = w / h;
      threeRef.current.camera.updateProjectionMatrix();
      threeRef.current.renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (threeRef.current) {
        if (threeRef.current.animId) {
          cancelAnimationFrame(threeRef.current.animId);
        }
        threeRef.current.renderer.dispose();
      }
      container.innerHTML = '';
      soundEngine.stopEngine();
    };
  }, [PLANE_X, SEA_LEVEL]);

  // Spawn Rock Obstacles
  const spawnObstaclePair = useCallback(() => {
    if (!threeRef.current) return;
    const { scene, obstacles } = threeRef.current;

    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x4a3c35,
      roughness: 0.9,
      metalness: 0.1,
      flatShading: true,
    });

    const gapHeight = 6.4;
    const gapY = THREE.MathUtils.randFloat(-2.0, 3.0);

    // Bottom Rock
    const bottomRockHeight = Math.max(1.0, (gapY - gapHeight / 2) - SEA_LEVEL);
    const bottomGeo = new THREE.CylinderGeometry(
      THREE.MathUtils.randFloat(1.0, 1.4),
      THREE.MathUtils.randFloat(1.7, 2.5),
      bottomRockHeight,
      8
    );
    const bottomRock = new THREE.Mesh(bottomGeo, rockMat);
    const bottomY = SEA_LEVEL + bottomRockHeight / 2;
    bottomRock.position.set(32, bottomY, 0);

    // Top Hanging Rock
    const topRockHeight = Math.max(1.0, 15.0 - (gapY + gapHeight / 2));
    const topGeo = new THREE.CylinderGeometry(
      THREE.MathUtils.randFloat(1.8, 2.6),
      THREE.MathUtils.randFloat(0.9, 1.4),
      topRockHeight,
      8
    );
    const topRock = new THREE.Mesh(topGeo, rockMat);
    const topY = (gapY + gapHeight / 2) + topRockHeight / 2;
    topRock.position.set(32, topY, 0);

    scene.add(bottomRock);
    scene.add(topRock);

    // Gap Coin
    let coinMesh: THREE.Mesh | undefined;
    if (Math.random() > 0.25) {
      const coinGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.08, 16);
      coinGeo.rotateX(Math.PI / 2);
      const coinMat = new THREE.MeshStandardMaterial({
        color: 0xffc837,
        metalness: 0.85,
        roughness: 0.2,
        emissive: 0x996500,
        emissiveIntensity: 0.35,
      });
      coinMesh = new THREE.Mesh(coinGeo, coinMat);
      coinMesh.position.set(32, gapY + THREE.MathUtils.randFloat(-0.8, 0.8), 0);
      scene.add(coinMesh);
    }

    obstacles.push({
      bottomMesh: bottomRock,
      topMesh: topRock,
      coinMesh,
      x: 32,
      radius: 1.4,
      bottomTopY: SEA_LEVEL + bottomRockHeight,
      topBottomY: gapY + gapHeight / 2,
      passed: false,
      coinCollected: false,
    });
  }, [SEA_LEVEL]);

  // Spawn Random Floating Coins in Open Sky
  const spawnFreeSkyCoin = useCallback(() => {
    if (!threeRef.current) return;
    const { scene } = threeRef.current;

    const coinGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.08, 16);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffc837,
      metalness: 0.85,
      roughness: 0.2,
      emissive: 0xaa7000,
      emissiveIntensity: 0.4,
    });
    const coinMesh = new THREE.Mesh(coinGeo, coinMat);
    const spawnY = THREE.MathUtils.randFloat(-3.5, 6.5);
    coinMesh.position.set(35, spawnY, 0);
    scene.add(coinMesh);

    gameStateRef.current.freeCoins.push({
      mesh: coinMesh,
      x: 35,
      y: spawnY,
      collected: false,
    });
  }, []);

  // Spawn Rare Floating Repair Toolkit (+35 HP)
  const spawnRepairKit = useCallback(() => {
    if (!threeRef.current) return;
    const { scene } = threeRef.current;

    const kitGroup = new THREE.Group();
    // Green / Red toolbox
    const boxGeo = new THREE.BoxGeometry(0.5, 0.4, 0.3);
    const boxMat = new THREE.MeshStandardMaterial({
      color: 0x2e7d32,
      roughness: 0.4,
      metalness: 0.3,
    });
    const box = new THREE.Mesh(boxGeo, boxMat);
    kitGroup.add(box);

    // White medical cross
    const crossGeo = new THREE.BoxGeometry(0.12, 0.28, 0.32);
    const crossMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const cross1 = new THREE.Mesh(crossGeo, crossMat);
    const cross2 = cross1.clone();
    cross2.rotation.z = Math.PI / 2;
    kitGroup.add(cross1);
    kitGroup.add(cross2);

    const spawnY = THREE.MathUtils.randFloat(-3.0, 5.5);
    kitGroup.position.set(35, spawnY, 0);
    scene.add(kitGroup);

    gameStateRef.current.repairKits.push({
      mesh: kitGroup,
      x: 35,
      y: spawnY,
      collected: false,
    });
  }, []);

  // Main Animation & Physics Loop
  useEffect(() => {
    let particleIdx = 0;

    const animate = () => {
      const animId = requestAnimationFrame(animate);
      if (threeRef.current) {
        threeRef.current.animId = animId;
      }

      if (!threeRef.current) return;
      const { scene, camera, renderer, planeGroup, propellerMesh, seaGeometry, originalSeaVertices, obstacles, particles, clouds, clock } = threeRef.current;
      const deltaTime = Math.min(clock.getDelta(), 0.05);
      const elapsedTime = clock.getElapsedTime();

      // If game not playing or paused, keep breathing
      if (!gameStateRef.current.isPlaying || gameStateRef.current.isPaused) {
        if (propellerMesh && !gameStateRef.current.isGameOver) {
          propellerMesh.rotation.x += 12.0 * deltaTime;
        }
        renderer.render(scene, camera);
        return;
      }

      if (gameStateRef.current.isGameOver) {
        renderer.render(scene, camera);
        return;
      }

      // 1. Skill Boosts Calculations
      const skills = pilotProfile.skills;
      const thrustMultiplier = 1.0 + (skills.engineThrust * 0.06);
      const stabilityFactor = 1.0 - (skills.stability * 0.05);
      const effectiveGravity = BASE_GRAVITY * stabilityFactor;
      const effectiveThrust = BASE_THRUST * thrustMultiplier;
      const magnetRadius = 1.35 * (1.0 + skills.coinMagnet * 0.35);

      // 2. Timers (Invulnerability & Roll Evasion)
      if (gameStateRef.current.invulnerableTimer > 0) {
        gameStateRef.current.invulnerableTimer -= deltaTime;
        const isInvul = gameStateRef.current.invulnerableTimer > 0;
        setIsInvulnerable(isInvul);
        // Visual Plane blinking
        planeGroup.visible = Math.floor(elapsedTime * 20) % 2 === 0;
      } else {
        planeGroup.visible = true;
        setIsInvulnerable(false);
      }

      // Roll Evasion Progress
      if (gameStateRef.current.rollTimer > 0) {
        gameStateRef.current.rollTimer -= deltaTime;
        // 360 degree spin around X axis
        planeGroup.rotation.x += (Math.PI * 2 / 0.85) * deltaTime;
        if (gameStateRef.current.rollTimer <= 0) {
          setIsRolling(false);
          planeGroup.rotation.x = 0;
        }
      }

      if (gameStateRef.current.rollCooldownTimer > 0) {
        gameStateRef.current.rollCooldownTimer -= deltaTime;
        setRollCooldown(Math.max(0, Math.ceil(gameStateRef.current.rollCooldownTimer)));
      }

      // Dynamic Weather Cycle Timer (Changes every 35-45 seconds)
      gameStateRef.current.weatherTimer += deltaTime;
      if (gameStateRef.current.weatherTimer >= 40.0) {
        gameStateRef.current.weatherTimer = 0;
        gameStateRef.current.weatherIndex = (gameStateRef.current.weatherIndex + 1) % WEATHER_CYCLE.length;
        const nextWeather = WEATHER_CYCLE[gameStateRef.current.weatherIndex];
        applyWeather(nextWeather);
      }

      // 3. Vertical Physics
      const isThrusting = gameStateRef.current.isThrusting;
      if (isThrusting) {
        gameStateRef.current.verticalVelocity += effectiveThrust * deltaTime;
      } else {
        gameStateRef.current.verticalVelocity -= effectiveGravity * deltaTime;
      }

      gameStateRef.current.verticalVelocity = Math.max(
        MAX_DOWN_SPEED,
        Math.min(MAX_UP_SPEED * thrustMultiplier, gameStateRef.current.verticalVelocity)
      );

      planeGroup.position.y += gameStateRef.current.verticalVelocity * deltaTime;

      // 4. 3D Attitude Pitch (unless barrel rolling)
      if (gameStateRef.current.rollTimer <= 0) {
        const targetPitch = gameStateRef.current.verticalVelocity * 0.055;
        planeGroup.rotation.z += (targetPitch - planeGroup.rotation.z) * 0.16;
        const targetRoll = (isThrusting ? 0.08 : -0.04) + Math.sin(elapsedTime * 3) * 0.02;
        planeGroup.rotation.x += (targetRoll - planeGroup.rotation.x) * 0.1;
      }

      // Propeller spin
      if (propellerMesh) {
        propellerMesh.rotation.x += (isThrusting ? 56.0 : 36.0) * deltaTime;
      }

      // Porco's trailing white aviator scarf wind fluttering animation
      if (threeRef.current.pilotScarfMesh) {
        const flapFreq = 16.0 + (gameStateRef.current.gameSpeed * 0.8);
        threeRef.current.pilotScarfMesh.rotation.z = Math.sin(elapsedTime * flapFreq) * 0.18 - 0.05;
        threeRef.current.pilotScarfMesh.rotation.y = 0.12 + Math.cos(elapsedTime * flapFreq * 0.7) * 0.08;
      }

      soundEngine.updateEngine(isThrusting, gameStateRef.current.gameSpeed / 10.0);

      // 5. Undulating Sea Waves
      const posAttr = seaGeometry.attributes.position;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const u = originalSeaVertices[i];
        const v = originalSeaVertices[i + 1];
        arr[i + 2] = Math.sin(u * 0.18 + elapsedTime * 2.8) * 0.22 +
                     Math.cos(v * 0.14 + elapsedTime * 1.9) * 0.18;
      }
      posAttr.needsUpdate = true;

      // 6. Engine Exhaust / Wake Particles
      const pPositions = particles.geometry.attributes.position.array as Float32Array;
      if (isThrusting || planeGroup.position.y < SEA_LEVEL + 1.2) {
        particleIdx = (particleIdx + 1) % 60;
        const pOffset = particleIdx * 3;
        pPositions[pOffset] = planeGroup.position.x - 0.9;
        pPositions[pOffset + 1] = planeGroup.position.y + 1.15 + (Math.random() - 0.5) * 0.2;
        pPositions[pOffset + 2] = (Math.random() - 0.5) * 0.3;
      }
      for (let i = 0; i < 60; i++) {
        pPositions[i * 3] -= (gameStateRef.current.gameSpeed + 5) * deltaTime;
      }
      particles.geometry.attributes.position.needsUpdate = true;

      // 7. Cloud Parallax Drift
      for (const cloud of clouds) {
        cloud.mesh.position.x -= cloud.speed * deltaTime;
        if (cloud.mesh.position.x < -35) {
          cloud.mesh.position.x = 65;
          cloud.mesh.position.y = THREE.MathUtils.randFloat(4, 15);
        }
      }

      // 8. Distance & Telemetry
      const distDelta = (gameStateRef.current.gameSpeed * 0.1) * deltaTime;
      gameStateRef.current.flightDistance += distDelta;
      gameStateRef.current.gameSpeed = 10.0 + gameStateRef.current.flightDistance * 0.045;

      const currentDist = Math.floor(gameStateRef.current.flightDistance);
      setDistance(currentDist);
      setSpeedKnots(Math.round(140 + currentDist * 0.4));
      setAltitude(Math.round(Math.max(50, (planeGroup.position.y - SEA_LEVEL) * 200)));

      // 9. Sea Crash & Ceiling Collision Check
      if (planeGroup.position.y <= SEA_LEVEL + 0.62 || planeGroup.position.y >= CEILING_LEVEL) {
        handleGameOver();
        return;
      }

      // 10. Spawning Systems (Obstacles, Floating Coins, Repair Kits)
      gameStateRef.current.spawnTimer += deltaTime;
      const spawnInterval = Math.max(1.2, 2.3 - gameStateRef.current.gameSpeed * 0.04);
      if (gameStateRef.current.spawnTimer >= spawnInterval) {
        spawnObstaclePair();
        // 45% chance to spawn a free floating coin in open air
        if (Math.random() < 0.45) {
          spawnFreeSkyCoin();
        }
        // 12% chance to spawn a repair kit
        if (Math.random() < 0.12 && gameStateRef.current.health < gameStateRef.current.maxHealth) {
          spawnRepairKit();
        }
        gameStateRef.current.spawnTimer = 0;
      }

      // 11. Move & Check Free Floating Coins
      const freeCoins = gameStateRef.current.freeCoins;
      for (let i = freeCoins.length - 1; i >= 0; i--) {
        const fc = freeCoins[i];
        fc.x -= gameStateRef.current.gameSpeed * deltaTime;
        fc.mesh.position.x = fc.x;
        fc.mesh.rotation.z += 4.0 * deltaTime;

        // Magnet attraction toward plane
        const distToPlane = Math.hypot(planeGroup.position.x - fc.x, planeGroup.position.y - fc.y);
        if (distToPlane < magnetRadius + 1.5 && skills.coinMagnet > 0) {
          fc.x += (planeGroup.position.x - fc.x) * 4.0 * deltaTime;
          fc.y += (planeGroup.position.y - fc.y) * 4.0 * deltaTime;
          fc.mesh.position.set(fc.x, fc.y, 0);
        }

        // Collection check
        if (distToPlane < magnetRadius && !fc.collected) {
          fc.collected = true;
          gameStateRef.current.bountiesCollected += 1;
          setBounties(gameStateRef.current.bountiesCollected);
          soundEngine.playCoinSound();
          scene.remove(fc.mesh);
          fc.mesh.geometry.dispose();
          freeCoins.splice(i, 1);
          continue;
        }

        if (fc.x < -26) {
          scene.remove(fc.mesh);
          fc.mesh.geometry.dispose();
          freeCoins.splice(i, 1);
        }
      }

      // 12. Move & Check Repair Toolkits
      const repairKits = gameStateRef.current.repairKits;
      for (let i = repairKits.length - 1; i >= 0; i--) {
        const rk = repairKits[i];
        rk.x -= gameStateRef.current.gameSpeed * deltaTime;
        rk.mesh.position.x = rk.x;
        rk.mesh.rotation.y += 2.5 * deltaTime;

        const distToPlane = Math.hypot(planeGroup.position.x - rk.x, planeGroup.position.y - rk.y);
        if (distToPlane < 1.4 && !rk.collected) {
          rk.collected = true;
          const healAmount = 35;
          const newHp = Math.min(gameStateRef.current.maxHealth, gameStateRef.current.health + healAmount);
          gameStateRef.current.health = newHp;
          setHealth(newHp);
          soundEngine.playHealSound();
          scene.remove(rk.mesh);
          repairKits.splice(i, 1);
          continue;
        }

        if (rk.x < -26) {
          scene.remove(rk.mesh);
          repairKits.splice(i, 1);
        }
      }

      // 13. Obstacles Collision & Durability / HP System
      const planeRadius = 0.68;
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const obs = obstacles[i];
        obs.x -= gameStateRef.current.gameSpeed * deltaTime;
        obs.bottomMesh.position.x = obs.x;
        obs.topMesh.position.x = obs.x;

        // Coin in gap
        if (obs.coinMesh && !obs.coinCollected) {
          obs.coinMesh.position.x = obs.x;
          obs.coinMesh.rotation.z += 3.5 * deltaTime;

          const distCoin = Math.hypot(planeGroup.position.x - obs.x, planeGroup.position.y - obs.coinMesh.position.y);
          if (distCoin < magnetRadius) {
            obs.coinCollected = true;
            gameStateRef.current.bountiesCollected += 1;
            setBounties(gameStateRef.current.bountiesCollected);
            soundEngine.playCoinSound();
            scene.remove(obs.coinMesh);
            obs.coinMesh.geometry.dispose();
            obs.coinMesh = undefined;
          }
        }

        // Rock collision check
        const distanceX = Math.abs(planeGroup.position.x - obs.x);
        if (distanceX < (obs.radius + planeRadius)) {
          const hitBottom = planeGroup.position.y - planeRadius < obs.bottomTopY;
          const hitTop = planeGroup.position.y + planeRadius > obs.topBottomY;

          if (hitBottom || hitTop) {
            // Check if player is currently invulnerable (post-hit or barrel roll)
            if (gameStateRef.current.invulnerableTimer <= 0) {
              // Deal damage (35 HP per hit)
              const damage = 35;
              const nextHp = gameStateRef.current.health - damage;
              gameStateRef.current.health = nextHp;
              setHealth(Math.max(0, nextHp));

              // Trigger damage flash & sound
              setDamageFlash(true);
              setTimeout(() => setDamageFlash(false), 200);

              if (nextHp <= 0) {
                handleGameOver();
                return;
              } else {
                soundEngine.playHitSound();
                // Knockback & invulnerability window (1.4s + bonus from stability skill)
                const invulDuration = 1.4 + (skills.stability * 0.1);
                gameStateRef.current.invulnerableTimer = invulDuration;
                // Bounce plane away slightly
                if (hitBottom) {
                  gameStateRef.current.verticalVelocity = 4.5;
                } else {
                  gameStateRef.current.verticalVelocity = -4.5;
                }
              }
            }
          }
        }

        // Clean offscreen
        if (obs.x < -26) {
          scene.remove(obs.bottomMesh);
          scene.remove(obs.topMesh);
          obs.bottomMesh.geometry.dispose();
          obs.topMesh.geometry.dispose();
          if (obs.coinMesh) {
            scene.remove(obs.coinMesh);
            obs.coinMesh.geometry.dispose();
          }
          obstacles.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
    };

    const animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [
    handleGameOver, 
    spawnObstaclePair, 
    spawnFreeSkyCoin, 
    spawnRepairKit, 
    applyWeather, 
    pilotProfile.skills, 
    SEA_LEVEL
  ]);

  // Input listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!gameStateRef.current.isPlaying || gameStateRef.current.isGameOver) {
          handleRestart();
          return;
        }
        gameStateRef.current.isThrusting = true;
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        handleTogglePause();
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
        triggerBarrelRoll();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        gameStateRef.current.isThrusting = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleRestart, handleTogglePause, triggerBarrelRoll]);

  // Global mouse & touch events for thrusting
  const startThrust = (e: React.MouseEvent | React.TouchEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('.no-game-input')) return;

    if (!gameStateRef.current.isPlaying || gameStateRef.current.isGameOver) {
      handleRestart();
      return;
    }
    gameStateRef.current.isThrusting = true;
  };

  const stopThrust = () => {
    gameStateRef.current.isThrusting = false;
  };

  const currentRank = getRankTitle(distance);
  const quote = PORCO_QUOTES[currentQuoteIndex];
  const weatherConfig = WEATHER_PRESETS[currentWeather];

  return (
    <div 
      className={`relative w-full h-full overflow-hidden select-none touch-none ${
        damageFlash ? 'ring-8 ring-red-600/70' : ''
      }`}
      onMouseDown={startThrust}
      onMouseUp={stopThrust}
      onTouchStart={startThrust}
      onTouchEnd={stopThrust}
    >
      {/* 3D Canvas WebGL Container */}
      <div ref={containerRef} className="w-full h-full absolute inset-0 z-0" />

      {/* Weather Change Toast Alert */}
      {weatherNotice && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-fadeIn">
          <div className="bg-[#20100a]/85 backdrop-blur-md border border-amber-500/40 px-5 py-2 rounded-full text-xs md:text-sm text-amber-200 shadow-xl flex items-center gap-2">
            <CloudSun className="w-4 h-4 text-amber-400" />
            <span>海域氣象變更：<strong className="text-white">{weatherNotice}</strong></span>
          </div>
        </div>
      )}

      {/* Level Up Banner Alert */}
      {levelUpAlert && (
        <div className="absolute top-28 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-bounce">
          <div className="bg-gradient-to-r from-red-600 to-amber-600 border-2 border-yellow-300 px-6 py-2.5 rounded-2xl text-white shadow-2xl flex items-center gap-2.5 font-display">
            <Sparkles className="w-5 h-5 text-yellow-300" />
            <span className="font-bold text-sm md:text-base">
              飛行等級晉升！達到了 Lv.{levelUpAlert}，獲得 1 點改裝點數！
            </span>
          </div>
        </div>
      )}

      {/* Top Floating Vintage Aviation HUD */}
      <header className="absolute top-4 left-0 right-0 z-20 px-3 md:px-8 flex items-center justify-between pointer-events-none">
        {/* Left: Porco Portrait, Brand Wordmark & Health Durability Bar */}
        <div className="flex items-center gap-2.5 md:gap-3 pointer-events-auto">
          {/* Animated Porco Rosso Pilot Portrait */}
          <div 
            onClick={onOpenSkills}
            className="cursor-pointer group relative p-1 rounded-2xl bg-gradient-to-b from-[#3d1e13] to-[#221008] border-2 border-amber-500/40 hover:border-amber-400 shadow-xl transition-transform hover:scale-105 active:scale-95"
            title="點擊查看飛行員波爾哥與機體改裝"
          >
            <PorcoAvatar size={46} mood={health <= 35 ? 'injured' : 'normal'} showBadge={true} />
            <div className="absolute -bottom-1 -left-1 bg-red-700 text-white font-mono font-bold text-[9px] px-1.5 py-0.2 rounded-full border border-amber-300">
              Lv.{pilotProfile.level}
            </div>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h1 className="text-base md:text-xl font-bold tracking-wider text-amber-100 font-cinzel drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                PORCO ROSSO
              </h1>
              {/* Weather Status Tag */}
              <span className={`text-[10px] px-2 py-0.5 rounded-full border ${weatherConfig.badgeClass} font-sans-hud hidden sm:inline-flex items-center gap-1`}>
                <CloudSun className="w-3 h-3" />
                {weatherConfig.name}
              </span>
            </div>

            {/* Health Bar (Plane Durability) */}
            <div className="mt-1 flex items-center gap-2">
              <Heart className={`w-3.5 h-3.5 ${health <= 35 ? 'text-red-500 animate-pulse' : 'text-red-400'}`} />
              <div className="w-24 md:w-36 h-2.5 bg-black/60 rounded-full overflow-hidden border border-amber-900/60 shadow-inner">
                <div 
                  className={`h-full transition-all duration-300 ${
                    health > 60 ? 'bg-gradient-to-r from-emerald-500 to-green-400' :
                    health > 30 ? 'bg-gradient-to-r from-amber-500 to-yellow-400' :
                    'bg-gradient-to-r from-red-600 to-rose-500'
                  }`}
                  style={{ width: `${Math.max(0, (health / maxHealth) * 100)}%` }}
                />
              </div>
              <span className="font-mono text-xs font-bold text-amber-200 tabular-nums">
                {Math.max(0, Math.ceil(health))}/{maxHealth}
              </span>
            </div>
          </div>
        </div>

        {/* Center: Live Flight Telemetry */}
        <div className="flex items-center gap-1.5 md:gap-3 pointer-events-auto">
          {/* Distance */}
          <div className="flex items-center gap-1.5 bg-[#25120c]/75 backdrop-blur-md border border-amber-500/25 px-2.5 md:px-3 py-1.5 rounded-lg text-amber-100 shadow-md">
            <Compass className="w-4 h-4 text-amber-400" />
            <div className="flex flex-col leading-none">
              <span className="text-[9px] text-amber-300/70 font-sans-hud">飛行距離</span>
              <span className="font-mono text-sm md:text-base font-bold tabular-nums text-white">
                {distance} <span className="text-[10px] font-normal text-amber-200/70">浬</span>
              </span>
            </div>
          </div>

          {/* Bounties */}
          <div className="flex items-center gap-1.5 bg-[#25120c]/75 backdrop-blur-md border border-amber-500/25 px-2.5 md:px-3 py-1.5 rounded-lg text-amber-100 shadow-md">
            <Coins className="w-4 h-4 text-yellow-400" />
            <div className="flex flex-col leading-none">
              <span className="text-[9px] text-amber-300/70 font-sans-hud">懸賞金幣</span>
              <span className="font-mono text-sm md:text-base font-bold tabular-nums text-yellow-300">
                {bounties}
              </span>
            </div>
          </div>

          {/* Best Record */}
          <div className="hidden sm:flex items-center gap-1.5 bg-[#25120c]/75 backdrop-blur-md border border-amber-500/25 px-2.5 md:px-3 py-1.5 rounded-lg text-amber-100 shadow-md">
            <Trophy className="w-4 h-4 text-amber-300" />
            <div className="flex flex-col leading-none">
              <span className="text-[9px] text-amber-300/70 font-sans-hud">最佳紀錄</span>
              <span className="font-mono text-sm md:text-base font-bold tabular-nums text-amber-200">
                {bestDistance} <span className="text-[10px] font-normal text-amber-200/70">浬</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Functional Controls */}
        <div className="flex items-center gap-1.5 md:gap-2 pointer-events-auto">
          {isPlaying && (
            <button
              onClick={handleTogglePause}
              className="p-2 rounded-lg bg-[#25120c]/75 backdrop-blur-md border border-amber-500/25 text-amber-100 hover:text-white hover:bg-[#381a11]/80 transition-colors shadow-md"
              title={isPaused ? "繼續飛行" : "暫停"}
              aria-label={isPaused ? "繼續飛行" : "暫停"}
            >
              {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          )}

          <button
            onClick={handleToggleMute}
            className="p-2 rounded-lg bg-[#25120c]/75 backdrop-blur-md border border-amber-500/25 text-amber-100 hover:text-white hover:bg-[#381a11]/80 transition-colors shadow-md"
            title={isMuted ? "開啟發動機音效" : "靜音"}
            aria-label={isMuted ? "開啟發動機音效" : "靜音"}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          {/* Pilot Skills Upgrade Button */}
          <button
            onClick={onOpenSkills}
            className="relative p-2 rounded-lg bg-[#25120c]/75 backdrop-blur-md border border-amber-500/25 text-amber-100 hover:text-white hover:bg-[#381a11]/80 transition-colors shadow-md"
            title="飛行員技能與機體改裝"
            aria-label="飛行員技能與機體改裝"
          >
            <Zap className="w-4 h-4 text-yellow-400" />
            {pilotProfile.skillPoints > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 rounded-full text-[9px] font-bold text-white flex items-center justify-center animate-bounce shadow">
                {pilotProfile.skillPoints}
              </span>
            )}
          </button>

          <button
            onClick={onOpenLog}
            className="p-2 rounded-lg bg-[#25120c]/75 backdrop-blur-md border border-amber-500/25 text-amber-100 hover:text-white hover:bg-[#381a11]/80 transition-colors shadow-md"
            title="飛行日誌與戰績"
            aria-label="飛行日誌與戰績"
          >
            <BookOpen className="w-4 h-4 text-amber-300" />
          </button>

          <button
            onClick={onOpenAbout}
            className="p-2 rounded-lg bg-[#25120c]/75 backdrop-blur-md border border-amber-500/25 text-amber-100 hover:text-white hover:bg-[#381a11]/80 transition-colors shadow-md"
            title="關於薩伏亞 S.21"
            aria-label="關於薩伏亞 S.21"
          >
            <Info className="w-4 h-4 text-amber-300" />
          </button>
        </div>
      </header>

      {/* Secondary Flight Speed & Altitude Indicator (Bottom Left) */}
      {isPlaying && !isGameOver && (
        <div className="absolute bottom-6 left-6 z-10 hidden md:flex items-center gap-4 bg-[#20100a]/65 backdrop-blur-sm border border-amber-500/20 px-3.5 py-2 rounded-xl text-xs text-amber-100/90 pointer-events-none shadow-md">
          <div className="flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-amber-300/70">巡航時速:</span>
            <span className="font-mono font-semibold tabular-nums text-white">{speedKnots}</span>
            <span className="text-[10px] text-amber-200/60">節</span>
          </div>
          <span className="text-amber-500/30">|</span>
          <div className="flex items-center gap-1.5">
            <span className="text-amber-300/70">高度:</span>
            <span className="font-mono font-semibold tabular-nums text-white">{altitude}</span>
            <span className="text-[10px] text-amber-200/60">呎</span>
          </div>
          <span className="text-amber-500/30">|</span>
          <div className="flex items-center gap-1.5">
            <span className="text-amber-300/70">氣候:</span>
            <span className="font-semibold text-amber-200">{weatherConfig.name}</span>
          </div>
        </div>
      )}

      {/* Active Barrel Roll / Evasion Action Button (Bottom Right) */}
      {isPlaying && !isGameOver && pilotProfile.skills.barrelRoll > 0 && (
        <div className="absolute bottom-6 right-28 sm:right-6 z-20">
          <button
            onClick={triggerBarrelRoll}
            disabled={rollCooldown > 0}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold font-sans-hud shadow-lg transition-all ${
              rollCooldown > 0
                ? 'bg-stone-900/80 border-stone-700 text-stone-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 border-amber-300 text-white active:scale-95 shadow-red-900/50'
            }`}
            title="特技桶滾 (Shift / E 鍵)"
          >
            <RotateCw className={`w-4 h-4 ${isRolling ? 'animate-spin' : ''}`} />
            <span>{rollCooldown > 0 ? `迴避 (${rollCooldown}s)` : '特技桶滾迴避'}</span>
          </button>
        </div>
      )}

      {/* Bottom Hint on first start */}
      {isPlaying && !isGameOver && distance < 10 && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 text-center pointer-events-none transition-opacity duration-700">
          <div className="bg-[#20100a]/80 backdrop-blur-md border border-amber-500/30 px-5 py-2 rounded-full text-xs md:text-sm text-amber-100 shadow-lg animate-pulse-glow">
            長按【空白鍵】、【↑】或【長按螢幕】發動發動機向上升空；單次擦撞岩石扣血耐久度
          </div>
        </div>
      )}

      {/* Mobile Touch Flight Stick Button */}
      {isPlaying && !isGameOver && (
        <div className="absolute bottom-6 right-6 z-20 sm:hidden">
          <button
            onTouchStart={(e) => {
              e.stopPropagation();
              gameStateRef.current.isThrusting = true;
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              gameStateRef.current.isThrusting = false;
            }}
            className="w-20 h-20 rounded-full bg-gradient-to-t from-[#b71c1c] to-[#e53935] border-2 border-amber-300 text-white font-bold text-xs tracking-wider flex flex-col items-center justify-center shadow-2xl active:scale-95 transition-transform"
          >
            <span>攀升</span>
            <span className="text-[9px] opacity-80">THRUST</span>
          </button>
        </div>
      )}

      {/* Welcome / Start Flight Screen */}
      {!isPlaying && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 no-game-input">
          <div className="relative max-w-lg w-full bg-gradient-to-b from-[#2b170e] to-[#1c0f0a] border-2 border-[#b84332] rounded-2xl p-6 md:p-8 text-center shadow-2xl text-amber-50">
            {/* Porco Rosso Hero Portrait */}
            <div className="flex justify-center mb-3">
              <div className="p-2 rounded-3xl bg-gradient-to-br from-[#4a2215] to-[#1a0a05] border-2 border-amber-400/60 shadow-2xl animate-float-gentle">
                <PorcoAvatar size={82} mood="normal" showBadge={true} />
              </div>
            </div>

            <div className="text-xs uppercase tracking-widest text-amber-400 font-medium mb-1">
              Studio Ghibli Tribute · 1929 亞德里亞海
            </div>

            <h2 className="text-2xl md:text-3xl font-extrabold text-[#f6ecd9] tracking-wider mb-2 font-display">
              紅豬：亞德里海的黃昏飛行
            </h2>
            <div className="w-16 h-0.5 bg-[#b84332] mx-auto mb-4" />

            <p className="text-sm md:text-base text-amber-100/90 leading-relaxed mb-6 font-display">
              『即使世界充滿狂瀾，藍天與大海永遠屬於真正的飛行家。』<br/>
              駕駛紅色飛行艇「薩伏亞 S.21」，在動態變換的晴空、落霞與迷霧中巡航，收集空賊遺落的金色懸賞幣！
            </p>

            {/* Quick guide */}
            <div className="bg-[#180a06]/80 border border-amber-900/50 rounded-xl p-3.5 mb-6 text-xs text-amber-200/80 text-left flex flex-col gap-1.5 font-sans-hud">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-amber-300">飛行操縱：</span>
                <span>長按【空白鍵】/【↑】/【滑鼠或螢幕長按】</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-amber-300">機體耐久度：</span>
                <span>機體具備耐久血量，撞擊礁岩扣血而非秒殺；沿途可拾取修理包</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-amber-300">技能與天氣：</span>
                <span>積累航程解鎖引擎增壓、磁鐵與桶滾；氣候將隨時間動態更迭</span>
              </div>
            </div>

            <button
              onClick={handleRestart}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#c62828] via-[#d32f2f] to-[#b71c1c] hover:brightness-110 text-white font-bold text-base md:text-lg tracking-widest shadow-lg shadow-red-900/50 transition-all hover:scale-[1.02] active:scale-[0.98] border border-amber-400/30"
            >
              發動引擎 · 起飛巡航
            </button>
          </div>
        </div>
      )}

      {/* Paused Screen Overlay */}
      {isPaused && !isGameOver && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 no-game-input">
          <div className="bg-[#24130d] border border-amber-500/40 rounded-2xl p-6 text-center shadow-2xl max-w-sm w-full text-amber-50">
            <h3 className="text-xl font-bold mb-3 font-display text-amber-200">飛行已暫停</h3>
            <p className="text-xs text-amber-100/70 mb-5">水面微波蕩漾，薩伏亞 S.21 隨時準備再度咆哮。</p>
            <div className="flex gap-3">
              <button
                onClick={handleTogglePause}
                className="flex-1 py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm transition-colors"
              >
                繼續飛行
              </button>
              <button
                onClick={handleRestart}
                className="flex-1 py-2.5 px-4 rounded-xl bg-stone-700 hover:bg-stone-600 text-stone-200 font-semibold text-sm transition-colors"
              >
                重新啟程
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Screen (Retro Ghibli Nostalgic Card) */}
      {isGameOver && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-md p-4 no-game-input animate-fadeIn">
          <div className="relative max-w-md w-full bg-gradient-to-b from-[#fdf9f2] to-[#f4ebd9] border-4 border-[#b84332] rounded-2xl p-6 md:p-8 text-center shadow-2xl text-[#2b1f1d]">
            {/* Porco Rosso Reaction Avatar */}
            <div className="flex justify-center -mt-2 mb-2">
              <div className="p-1.5 rounded-2xl bg-[#faedd9] border-2 border-[#b84332]/40 shadow-md">
                <PorcoAvatar size={64} mood="injured" showBadge={false} />
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs text-[#8c2a1e] font-bold tracking-widest uppercase mb-1">
              <span className="w-5 h-px bg-[#8c2a1e]" />
              亞德里海的長風
              <span className="w-5 h-px bg-[#8c2a1e]" />
            </div>

            <blockquote className="text-xl md:text-2xl font-bold text-[#2a1c18] my-4 leading-snug tracking-wide font-display">
              {quote.quote}
            </blockquote>
            <p className="text-xs text-[#73534b] mb-6 font-display italic">
              ── {quote.speaker} ({quote.source})
            </p>

            {/* Flight Results Scoreboard */}
            <div className="bg-[#ebd9c1]/50 border border-[#b84332]/25 rounded-xl p-4 mb-6 flex flex-col gap-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#684941]">本次飛行里程</span>
                <span className="font-mono text-xl font-black text-[#b84332] tabular-nums">
                  {Math.floor(distance)} <span className="text-xs text-[#684941]">浬</span>
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#684941]">獲取懸賞金幣</span>
                <span className="font-mono text-lg font-bold text-amber-700 tabular-nums">
                  {bounties} <span className="text-xs text-[#684941]">枚</span>
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#684941]">累計飛行員等級</span>
                <span className="font-bold text-amber-800 font-sans-hud">
                  Lv.{pilotProfile.level} ({pilotProfile.skillPoints} 點可用)
                </span>
              </div>
              <div className="h-px bg-[#b84332]/20 my-0.5" />
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#684941]">評定頭銜</span>
                <span className="font-bold text-[#8c2a1e] font-display">
                  {currentRank.title}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2.5">
              <button
                onClick={handleRestart}
                className="w-full py-3 px-6 rounded-full bg-[#d32f2f] hover:bg-[#b71c1c] text-white font-bold text-base tracking-widest shadow-lg shadow-red-900/30 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                再度起飛 (按空白鍵重啟)
              </button>

              <div className="flex gap-2">
                <button
                  onClick={onOpenSkills}
                  className="flex-1 py-2 px-3 rounded-lg border border-amber-600 bg-amber-100/80 hover:bg-amber-100 text-amber-950 font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-700" />
                  機體改裝升級
                </button>
                <button
                  onClick={handleShareScore}
                  className="flex-1 py-2 px-3 rounded-lg border border-[#b84332]/40 bg-white/70 hover:bg-white text-[#5b3c34] font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#b84332]" />
                  {copiedShare ? "已複製戰報！" : "分享戰報"}
                </button>
                <button
                  onClick={onOpenLog}
                  className="py-2 px-3 rounded-lg border border-[#b84332]/40 bg-white/70 hover:bg-white text-[#5b3c34] font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <Award className="w-3.5 h-3.5 text-amber-600" />
                  日誌
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
