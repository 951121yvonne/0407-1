/**
 * 電流急急棒遊戲 (Wire Loop Game)
 * 功能：
 * 1. 偵測滑鼠按壓且在起點才開始
 * 2. 精準顏色碰撞偵測
 * 3. 動態紅棒障礙物
 * 4. 失敗震動效果與計時功能
 */

let gameState = "START"; // START, PLAY, GAMEOVER, WIN
let startTime;
let finishTime;
let currentLevel = 1;
const maxLevels = 3;
let shakeAmount = 0;

// 動態障礙物變數
let obsY = 100;
let obsSpeed = 3;
let obsX = 200;
let obsXSpeed = 4;
let obsY2 = 150;
let obsYSpeed2 = 5;

function setup() {
  createCanvas(600, 400);
  pixelDensity(1); // 確保高解析度螢幕下的顏色偵測座標準確
  textAlign(CENTER, CENTER);
}

function draw() {
  // --- 失敗震動邏輯 ---
  if (shakeAmount > 0) {
    translate(random(-shakeAmount, shakeAmount), random(-shakeAmount, shakeAmount));
    shakeAmount -= 0.6; // 震動逐漸衰減
  }

  background(92, 93, 103);

  if (gameState === "START") {
    drawMap();
    
    // 修正：必須在繪製半透明 UI 遮罩之前檢查顏色
    // 否則 get() 會因為遮罩混合顏色而無法偵測到純綠色 (START)
    if (mouseIsPressed && checkColor() === "START") {
      gameState = "PLAY";
      startTime = millis();
    }
    let startMsg = `第 ${currentLevel} 關\n`;
    startMsg += "請將滑鼠移至 淺粉色起點\n按住滑鼠開始遊戲";
    drawUI(startMsg);
  } 
  else if (gameState === "PLAY") {
    drawMap();
    moveObstacles();
    displayTimer();
    
    // 修正：必須在繪製黃色小點之前進行碰撞檢查
    // 否則偵測到的顏色會是小點本身的黃色，導致誤判為觸電
    let hit = checkColor();
    if (hit === "WALL" || hit === "OBSTACLE" || hit === "UNKNOWN") {
      triggerGameOver();
    } else if (hit === "FINISH") {
      resetLevel(); // 進入下一關前重置障礙物位置
      if (currentLevel < maxLevels) {
        currentLevel++;
        gameState = "START"; // 進入下一關，回到準備狀態
      } else {
        gameState = "WIN";
        finishTime = (millis() - startTime) / 1000;
      }
    }

    // 繪製玩家小點
    fill(255, 200, 0);
    noStroke();
    ellipse(mouseX, mouseY, 12, 12);

    // 規則：過程中放開滑鼠也算失敗
    if (!mouseIsPressed) {
      triggerGameOver();
    }
  } 
  else if (gameState === "GAMEOVER") {
    background(50);
    fill(255, 50, 50);
    textSize(50);
    text("觸電失敗！", width / 2, height / 2 - 20);
    textSize(20);
    fill(255);
    text("點擊畫面重回起點", width / 2, height / 2 + 50);
  } 
  else if (gameState === "WIN") {
    background(200, 255, 200);
    fill(0, 100, 0);
    textSize(50);
    text("成功達陣！", width / 2, height / 2 - 20);
    textSize(24);
    text("通關時間: " + finishTime.toFixed(2) + " 秒", width / 2, height / 2 + 40);
    fill(50);
    text("點擊畫面再次挑戰", width / 2, height / 2 + 90);
  }
}

function drawMap() {
  noStroke();
  
  // 1. 牆壁（偵測色）
  fill(92, 93, 103); 
  rect(0, 0, width, height);

  // 根據關卡繪製不同的路徑 (使用指定色碼)
  fill(196, 147, 176); 
  if (currentLevel === 1) {
    // Level 1: 寬敞的基礎路徑 (100px 寬)
    rect(20, 150, 180, 100);
    rect(150, 50, 100, 200);
    rect(150, 50, 350, 100);
    rect(450, 50, 100, 300);
    
    fill(237, 173, 199); // 起點
    rect(20, 175, 50, 50);
    fill(255, 255, 255); // 終點
    rect(475, 300, 50, 50);
    
    fill(107, 108, 117); // 障礙物
    rect(150, obsY, 100, 25); // 垂直移動棒
    rect(320, 50, 30, 60);    // 靜態窄口
  } 
  else if (currentLevel === 2) {
    // Level 2: 之字型路徑 (80px 寬)
    rect(50, 50, 500, 80);
    rect(470, 50, 80, 200);
    rect(50, 170, 500, 80);
    rect(50, 170, 80, 200);
    rect(50, 290, 500, 80);
    
    fill(237, 173, 199); // 起點
    rect(55, 65, 50, 50);
    fill(255, 255, 255); // 終點
    rect(480, 305, 50, 50);
    
    fill(107, 108, 117); // 障礙物
    // 修正：調整障礙物高度，確保 80px 寬的路徑不會被完全封死
    rect(250, 50, 30, 50); 
    rect(obsX, 200, 40, 50); // 水平移動障礙，留出上方空間
    rect(250, 320, 30, 50); 
  } 
  else if (currentLevel === 3) {
    // Level 3: 迴圈迷宮路徑 (50px 極窄)
    rect(50, 50, 50, 300);
    rect(50, 300, 500, 50);
    rect(500, 100, 50, 250);
    rect(200, 100, 350, 50);
    rect(200, 100, 50, 150);
    
    fill(237, 173, 199); // 起點
    rect(50, 50, 50, 50);
    fill(255, 255, 255); // 終點
    rect(200, 200, 50, 50);
    
    fill(107, 108, 117); // 複合障礙物
    // 修正：調整障礙物寬度/高度，確保 50px 的窄路仍有隙縫可過
    rect(50, obsY, 30, 30);
    rect(obsX, 300, 40, 30);
    rect(520, obsY2, 30, 30);
  }
}

function moveObstacles() {
  let speedBoost = (currentLevel - 1) * 1.5; // 隨關卡增加基礎速度
  
  if (currentLevel === 1) {
    obsY += (obsSpeed > 0 ? obsSpeed + speedBoost : obsSpeed - speedBoost);
    if (obsY > 220 || obsY < 50) obsSpeed *= -1;
  } 
  else if (currentLevel === 2) {
    obsX += (obsXSpeed > 0 ? obsXSpeed + speedBoost : obsXSpeed - speedBoost);
    if (obsX > 400 || obsX < 150) obsXSpeed *= -1;
  } 
  else if (currentLevel === 3) {
    let s = 3 + speedBoost;
    obsY += (obsSpeed > 0 ? s : -s);
    if (obsY > 270 || obsY < 100) obsSpeed *= -1;
    
    obsX += (obsXSpeed > 0 ? s : -s);
    if (obsX > 450 || obsX < 100) obsXSpeed *= -1;

    obsY2 += (obsYSpeed2 > 0 ? s + 1 : -(s + 1));
    if (obsY2 > 300 || obsY2 < 120) obsYSpeed2 *= -1;
  }
}

function checkColor() {
  // 邊界檢查：若滑鼠超出畫布，視為未知區域
  if (mouseX < 0 || mouseX >= width || mouseY < 0 || mouseY >= height) {
    return "UNKNOWN";
  }

  // 抓取滑鼠中心的顏色
  let c = get(mouseX, mouseY);
  
  // 判斷顏色邏輯
  if (c[0] === 237 && c[1] === 173 && c[2] === 199) return "START";
  if (c[0] === 255 && c[1] === 255 && c[2] === 255) return "FINISH";
  if (c[0] === 92 && c[1] === 93 && c[2] === 103) return "WALL";
  if (c[0] === 107 && c[1] === 108 && c[2] === 117) return "OBSTACLE";
  if (c[0] === 196 && c[1] === 147 && c[2] === 176) return "PATH";
  return "UNKNOWN";
}

function displayTimer() {
  let passed = (millis() - startTime) / 1000;
  fill(255);
  noStroke();
  rect(5, 5, 120, 50, 5);
  fill(0);
  textSize(16);
  textAlign(LEFT);
  text("🚩 關卡: " + currentLevel, 15, 22);
  text("⏱ 時間: " + passed.toFixed(2) + "s", 15, 42);
  textAlign(CENTER);
}

function drawUI(content) {
  fill(0, 150);
  rect(0, 0, width, height);
  fill(255);
  textSize(22);
  text(content, width / 2, height / 2);
}

function triggerGameOver() {
  gameState = "GAMEOVER";
  shakeAmount = 15; // 觸發畫面抖動
  // 如果是手機版，觸發物理震動
  if (window.navigator && window.navigator.vibrate) {
    window.navigator.vibrate(200);
  }
}

function resetLevel() {
  obsY = 100;
  obsX = 200;
  obsY2 = 150;
  // 重置速度方向
  obsSpeed = abs(obsSpeed);
  obsXSpeed = abs(obsXSpeed);
  obsYSpeed2 = abs(obsYSpeed2);
}

function mousePressed() {
  // 在結束或勝利畫面點擊可重玩
  if (gameState === "GAMEOVER" || gameState === "WIN") {
    resetLevel();
    currentLevel = 1;
    gameState = "START";
  }
}