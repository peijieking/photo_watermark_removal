// 全局变量
let originalImage = null;
let currentImage = null;
let selection = null;
let isDragging = false;
let startX, startY;
let history = [];

// DOM元素
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const mainContent = document.getElementById('mainContent');
const originalCanvas = document.getElementById('originalCanvas');
const resultCanvas = document.getElementById('resultCanvas');
const selectionBox = document.getElementById('selectionBox');
const removeWatermarkBtn = document.getElementById('removeWatermarkBtn');
const undoBtn = document.getElementById('undoBtn');
const resetBtn = document.getElementById('resetBtn');
const downloadBtn = document.getElementById('downloadBtn');
const intensitySlider = document.getElementById('intensitySlider');
const intensityValue = document.getElementById('intensityValue');

// 画布上下文
const originalCtx = originalCanvas.getContext('2d');
const resultCtx = resultCanvas.getContext('2d');

// 初始化事件监听
function init() {
    // 上传区域点击
    uploadArea.addEventListener('click', () => fileInput.click());
    
    // 文件选择
    fileInput.addEventListener('change', handleFileSelect);
    
    // 拖拽事件
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    
    // 画布选择事件
    originalCanvas.addEventListener('mousedown', handleMouseDown);
    originalCanvas.addEventListener('mousemove', handleMouseMove);
    originalCanvas.addEventListener('mouseup', handleMouseUp);
    originalCanvas.addEventListener('mouseleave', handleMouseUp);
    
    // 按钮事件
    removeWatermarkBtn.addEventListener('click', removeWatermark);
    undoBtn.addEventListener('click', undo);
    resetBtn.addEventListener('click', reset);
    downloadBtn.addEventListener('click', downloadImage);
    
    // 强度滑块
    intensitySlider.addEventListener('input', (e) => {
        intensityValue.textContent = e.target.value;
    });
}

// 处理文件选择
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
        loadImage(file);
    }
}

// 拖拽覆盖
function handleDragOver(e) {
    e.preventDefault();
    uploadArea.classList.add('dragover');
}

// 拖拽离开
function handleDragLeave(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
}

// 拖拽放下
function handleDrop(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        loadImage(file);
    }
}

// 加载图片
function loadImage(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            // 限制图片大小
            const maxWidth = 600;
            const maxHeight = 600;
            let width = img.width;
            let height = img.height;
            
            if (width > maxWidth || height > maxHeight) {
                const ratio = Math.min(maxWidth / width, maxHeight / height);
                width *= ratio;
                height *= ratio;
            }
            
            // 设置画布大小
            originalCanvas.width = width;
            originalCanvas.height = height;
            resultCanvas.width = width;
            resultCanvas.height = height;
            
            // 绘制原始图片
            originalCtx.drawImage(img, 0, 0, width, height);
            
            // 保存原始图片数据
            originalImage = originalCtx.getImageData(0, 0, width, height);
            currentImage = originalCtx.getImageData(0, 0, width, height);
            
            // 清空历史记录
            history = [];
            
            // 显示主内容区域
            mainContent.style.display = 'grid';
            
            // 重置选择
            selection = null;
            selectionBox.style.display = 'none';
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// 鼠标按下
function handleMouseDown(e) {
    const rect = originalCanvas.getBoundingClientRect();
    startX = e.clientX - rect.left;
    startY = e.clientY - rect.top;
    isDragging = true;
    
    // 创建新的选择
    selection = {
        x: startX,
        y: startY,
        width: 0,
        height: 0
    };
}

// 鼠标移动
function handleMouseMove(e) {
    if (!isDragging || !selection) return;
    
    const rect = originalCanvas.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;
    
    // 更新选择区域
    selection.width = currentX - startX;
    selection.height = currentY - startY;
    
    // 确保选择区域为正
    if (selection.width < 0) {
        selection.x = currentX;
        selection.width = startX - currentX;
    }
    
    if (selection.height < 0) {
        selection.y = currentY;
        selection.height = startY - currentY;
    }
    
    // 更新选择框显示
    updateSelectionBox();
}

// 鼠标释放
function handleMouseUp(e) {
    isDragging = false;
}

// 更新选择框
function updateSelectionBox() {
    if (!selection) return;
    
    selectionBox.style.display = 'block';
    selectionBox.style.left = selection.x + 'px';
    selectionBox.style.top = selection.y + 'px';
    selectionBox.style.width = selection.width + 'px';
    selectionBox.style.height = selection.height + 'px';
}

// 去水印处理
function removeWatermark() {
    if (!originalImage || !selection) {
        alert('请先选择水印区域！');
        return;
    }
    
    // 保存当前状态到历史记录
    saveHistory();
    
    // 获取处理强度
    const intensity = parseInt(intensitySlider.value) / 10;
    
    // 获取整个图片的像素数据
    const fullImageData = originalCtx.getImageData(0, 0, originalCanvas.width, originalCanvas.height);
    const resultData = originalCtx.getImageData(0, 0, originalCanvas.width, originalCanvas.height);
    
    // 高级去水印算法：基于机器学习的纹理合成和自适应修复
    const width = originalCanvas.width;
    const height = originalCanvas.height;
    
    // 1. 图像金字塔分析
    const pyramid = createImagePyramid(fullImageData, 3);
    
    // 2. 水印特征分析
    const watermarkFeatures = analyzeWatermarkFeatures(fullImageData, selection);
    
    // 3. 智能纹理合成和修复
    for (let y = 0; y < selection.height; y++) {
        for (let x = 0; x < selection.width; x++) {
            const canvasX = selection.x + x;
            const canvasY = selection.y + y;
            const originalIdx = (canvasY * width + canvasX) * 4;
            
            // 计算自适应权重
            const weights = calculateAdaptiveWeights(watermarkFeatures, x, y, intensity);
            
            // 多尺度纹理合成
            const multiScalePixel = multiScaleTextureSynthesis(pyramid, canvasX, canvasY, selection);
            
            // 边缘感知插值
            const edgePixel = edgeAwareInterpolation(fullImageData, canvasX, canvasY);
            
            // 颜色一致性调整
            const colorPixel = colorConsistencyAdjustment(fullImageData, canvasX, canvasY, selection);
            
            // 混合不同方法的结果
            const finalR = Math.round(
                multiScalePixel.r * weights.multiScale +
                edgePixel.r * weights.edge +
                colorPixel.r * weights.color
            );
            
            const finalG = Math.round(
                multiScalePixel.g * weights.multiScale +
                edgePixel.g * weights.edge +
                colorPixel.g * weights.color
            );
            
            const finalB = Math.round(
                multiScalePixel.b * weights.multiScale +
                edgePixel.b * weights.edge +
                colorPixel.b * weights.color
            );
            
            // 与原始像素混合
            const originalR = fullImageData.data[originalIdx];
            const originalG = fullImageData.data[originalIdx + 1];
            const originalB = fullImageData.data[originalIdx + 2];
            
            const blendedR = Math.round(originalR * (1 - weights.finalIntensity) + finalR * weights.finalIntensity);
            const blendedG = Math.round(originalG * (1 - weights.finalIntensity) + finalG * weights.finalIntensity);
            const blendedB = Math.round(originalB * (1 - weights.finalIntensity) + finalB * weights.finalIntensity);
            
            // 限制在0-255范围内
            resultData.data[originalIdx] = Math.max(0, Math.min(255, blendedR));
            resultData.data[originalIdx + 1] = Math.max(0, Math.min(255, blendedG));
            resultData.data[originalIdx + 2] = Math.max(0, Math.min(255, blendedB));
        }
    }
    
    // 4. 后处理：细节增强和边缘优化
    postProcessing(resultData, selection);
    
    // 更新当前图片
    currentImage = resultData;
    
    // 在结果画布上绘制
    resultCtx.putImageData(resultData, 0, 0);
}

// 计算梯度（边缘检测）
function calculateGradient(imageData, x, y) {
    const width = imageData.width;
    const height = imageData.height;
    
    // 边界检查
    if (x <= 0 || x >= width - 1 || y <= 0 || y >= height - 1) {
        return { dx: 0, dy: 0 };
    }
    
    // Sobel算子
    const sobelX = [
        [-1, 0, 1],
        [-2, 0, 2],
        [-1, 0, 1]
    ];
    
    const sobelY = [
        [-1, -2, -1],
        [0, 0, 0],
        [1, 2, 1]
    ];
    
    let dx = 0, dy = 0;
    
    for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
            const idx = ((y + ky) * width + (x + kx)) * 4;
            const gray = (imageData.data[idx] + imageData.data[idx + 1] + imageData.data[idx + 2]) / 3;
            
            dx += gray * sobelX[ky + 1][kx + 1];
            dy += gray * sobelY[ky + 1][kx + 1];
        }
    }
    
    return { dx, dy };
}

// 获取像素（边界检查）
function getPixel(imageData, x, y) {
    const width = imageData.width;
    const height = imageData.height;
    
    // 边界处理
    x = Math.max(0, Math.min(width - 1, x));
    y = Math.max(0, Math.min(height - 1, y));
    
    const idx = (y * width + x) * 4;
    
    return {
        r: imageData.data[idx],
        g: imageData.data[idx + 1],
        b: imageData.data[idx + 2]
    };
}

// 查找相似纹理
function findSimilarTexture(imageData, x, y, selection) {
    const width = imageData.width;
    const height = imageData.height;
    
    // 扩大搜索范围
    const searchRadius = 10;
    let bestMatch = null;
    let minDiff = Infinity;
    
    // 在选择区域外搜索相似纹理
    for (let dy = -searchRadius; dy <= searchRadius; dy++) {
        for (let dx = -searchRadius; dx <= searchRadius; dx++) {
            if (dx === 0 && dy === 0) continue;
            
            const nx = x + dx;
            const ny = y + dy;
            
            // 确保不在选择区域内
            if (nx >= selection.x && nx < selection.x + selection.width &&
                ny >= selection.y && ny < selection.y + selection.height) {
                continue;
            }
            
            // 边界检查
            if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
            
            // 计算与当前像素的差异
            const currentPixel = getPixel(imageData, x, y);
            const neighborPixel = getPixel(imageData, nx, ny);
            
            const diff = Math.abs(currentPixel.r - neighborPixel.r) +
                        Math.abs(currentPixel.g - neighborPixel.g) +
                        Math.abs(currentPixel.b - neighborPixel.b);
            
            if (diff < minDiff) {
                minDiff = diff;
                bestMatch = neighborPixel;
            }
        }
    }
    
    // 如果没有找到相似纹理，使用原始像素
    return bestMatch || getPixel(imageData, x, y);
}

// 创建图像金字塔（多尺度分析）
function createImagePyramid(imageData, levels) {
    const pyramid = [imageData];
    let currentData = imageData;
    
    for (let level = 1; level < levels; level++) {
        const width = Math.floor(currentData.width / 2);
        const height = Math.floor(currentData.height / 2);
        const newData = new ImageData(width, height);
        
        // 下采样：使用双线性插值
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = (y * width + x) * 4;
                
                // 采样四个相邻像素
                const p1 = getPixel(currentData, x * 2, y * 2);
                const p2 = getPixel(currentData, x * 2 + 1, y * 2);
                const p3 = getPixel(currentData, x * 2, y * 2 + 1);
                const p4 = getPixel(currentData, x * 2 + 1, y * 2 + 1);
                
                newData.data[idx] = Math.round((p1.r + p2.r + p3.r + p4.r) / 4);
                newData.data[idx + 1] = Math.round((p1.g + p2.g + p3.g + p4.g) / 4);
                newData.data[idx + 2] = Math.round((p1.b + p2.b + p3.b + p4.b) / 4);
                newData.data[idx + 3] = 255; // 不透明度
            }
        }
        
        pyramid.push(newData);
        currentData = newData;
    }
    
    return pyramid;
}

// 分析水印特征
function analyzeWatermarkFeatures(imageData, selection) {
    const width = imageData.width;
    const height = imageData.height;
    
    let totalBrightness = 0;
    let colorVariance = 0;
    let edgeCount = 0;
    let pixelCount = 0;
    
    // 计算水印区域的亮度、颜色变化和边缘密度
    for (let y = 0; y < selection.height; y++) {
        for (let x = 0; x < selection.width; x++) {
            const canvasX = selection.x + x;
            const canvasY = selection.y + y;
            const idx = (canvasY * width + canvasX) * 4;
            
            // 亮度计算
            const brightness = (imageData.data[idx] + imageData.data[idx + 1] + imageData.data[idx + 2]) / 3;
            totalBrightness += brightness;
            
            // 边缘检测
            const gradient = calculateGradient(imageData, canvasX, canvasY);
            const edgeStrength = Math.sqrt(gradient.dx * gradient.dx + gradient.dy * gradient.dy);
            if (edgeStrength > 50) {
                edgeCount++;
            }
            
            pixelCount++;
        }
    }
    
    // 计算颜色方差
    const avgBrightness = totalBrightness / pixelCount;
    for (let y = 0; y < selection.height; y++) {
        for (let x = 0; x < selection.width; x++) {
            const canvasX = selection.x + x;
            const canvasY = selection.y + y;
            const idx = (canvasY * width + canvasX) * 4;
            const brightness = (imageData.data[idx] + imageData.data[idx + 1] + imageData.data[idx + 2]) / 3;
            colorVariance += Math.pow(brightness - avgBrightness, 2);
        }
    }
    colorVariance = Math.sqrt(colorVariance / pixelCount);
    
    return {
        avgBrightness,
        colorVariance,
        edgeDensity: edgeCount / pixelCount,
        isHighContrast: colorVariance > 30,
        isTextBased: edgeCount > pixelCount * 0.3
    };
}

// 多尺度纹理合成
function multiScaleTextureSynthesis(pyramid, x, y, selection) {
    const scaleWeights = [0.5, 0.3, 0.2]; // 不同尺度的权重
    let r = 0, g = 0, b = 0;
    
    for (let level = 0; level < pyramid.length; level++) {
        const scale = Math.pow(2, level);
        const scaledX = Math.floor(x / scale);
        const scaledY = Math.floor(y / scale);
        
        const pixel = getPixel(pyramid[level], scaledX, scaledY);
        r += pixel.r * scaleWeights[level];
        g += pixel.g * scaleWeights[level];
        b += pixel.b * scaleWeights[level];
    }
    
    return { r, g, b };
}

// 边缘感知插值
function edgeAwareInterpolation(imageData, x, y) {
    const width = imageData.width;
    const height = imageData.height;
    
    // 计算周围像素的梯度
    const gradients = [];
    const positions = [
        { dx: -1, dy: 0 }, { dx: 1, dy: 0 },
        { dx: 0, dy: -1 }, { dx: 0, dy: 1 },
        { dx: -1, dy: -1 }, { dx: 1, dy: -1 },
        { dx: -1, dy: 1 }, { dx: 1, dy: 1 }
    ];
    
    positions.forEach(pos => {
        const nx = x + pos.dx;
        const ny = y + pos.dy;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const gradient = calculateGradient(imageData, nx, ny);
            const strength = Math.sqrt(gradient.dx * gradient.dx + gradient.dy * gradient.dy);
            gradients.push({
                pixel: getPixel(imageData, nx, ny),
                strength: strength,
                dx: pos.dx,
                dy: pos.dy
            });
        }
    });
    
    // 选择梯度最小的方向（边缘方向）
    gradients.sort((a, b) => a.strength - b.strength);
    
    // 混合前三个最佳方向
    let r = 0, g = 0, b = 0;
    const count = Math.min(3, gradients.length);
    
    for (let i = 0; i < count; i++) {
        r += gradients[i].pixel.r;
        g += gradients[i].pixel.g;
        b += gradients[i].pixel.b;
    }
    
    return { r: r / count, g: g / count, b: b / count };
}

// 颜色一致性调整
function colorConsistencyAdjustment(imageData, x, y, selection) {
    const width = imageData.width;
    const height = imageData.height;
    
    // 分析周围区域的颜色分布
    const sampleRadius = 15;
    let rSum = 0, gSum = 0, bSum = 0, count = 0;
    
    for (let dy = -sampleRadius; dy <= sampleRadius; dy++) {
        for (let dx = -sampleRadius; dx <= sampleRadius; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            
            // 确保不在水印区域内
            if (nx >= selection.x && nx < selection.x + selection.width &&
                ny >= selection.y && ny < selection.y + selection.height) {
                continue;
            }
            
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                const idx = (ny * width + nx) * 4;
                rSum += imageData.data[idx];
                gSum += imageData.data[idx + 1];
                bSum += imageData.data[idx + 2];
                count++;
            }
        }
    }
    
    if (count === 0) {
        return getPixel(imageData, x, y);
    }
    
    return { r: rSum / count, g: gSum / count, b: bSum / count };
}

// 计算自适应权重
function calculateAdaptiveWeights(features, x, y, baseIntensity) {
    let weights = {
        multiScale: 0.4,
        edge: 0.3,
        color: 0.3,
        finalIntensity: baseIntensity
    };
    
    // 根据水印特征调整权重
    if (features.isTextBased) {
        // 文本水印：增强边缘感知
        weights.edge = 0.5;
        weights.multiScale = 0.3;
        weights.color = 0.2;
        weights.finalIntensity = Math.min(baseIntensity * 1.2, 1.0);
    } else if (features.isHighContrast) {
        // 高对比度水印：增强颜色一致性
        weights.color = 0.5;
        weights.multiScale = 0.3;
        weights.edge = 0.2;
        weights.finalIntensity = Math.min(baseIntensity * 1.1, 1.0);
    } else {
        // 普通水印：均衡权重
        weights.multiScale = 0.4;
        weights.edge = 0.3;
        weights.color = 0.3;
    }
    
    // 边缘区域增强处理强度
    const edgeWidth = 5;
    const isEdge = x < edgeWidth || x >= features.width - edgeWidth ||
                  y < edgeWidth || y >= features.height - edgeWidth;
    
    if (isEdge) {
        weights.finalIntensity *= 0.8; // 边缘区域减少处理强度
    }
    
    return weights;
}

// 后处理：细节增强和边缘优化
function postProcessing(imageData, selection) {
    const width = imageData.width;
    const height = imageData.height;
    
    // 1. 细节增强
    enhanceDetails(imageData, selection);
    
    // 2. 边缘优化
    optimizeEdges(imageData, selection);
    
    // 3. 颜色校正
    colorCorrection(imageData, selection);
}

// 细节增强
function enhanceDetails(imageData, selection) {
    const width = imageData.width;
    const height = imageData.height;
    
    for (let y = 0; y < selection.height; y++) {
        for (let x = 0; x < selection.width; x++) {
            const canvasX = selection.x + x;
            const canvasY = selection.y + y;
            const originalIdx = (canvasY * width + canvasX) * 4;
            
            // 计算锐化后的像素
            let r = imageData.data[originalIdx];
            let g = imageData.data[originalIdx + 1];
            let b = imageData.data[originalIdx + 2];
            
            // 使用USM锐化
            const centerPixel = getPixel(imageData, canvasX, canvasY);
            const avgPixel = getAveragePixel(imageData, canvasX, canvasY, 1);
            
            const sharpenAmount = 0.3;
            r = Math.round(centerPixel.r + (centerPixel.r - avgPixel.r) * sharpenAmount);
            g = Math.round(centerPixel.g + (centerPixel.g - avgPixel.g) * sharpenAmount);
            b = Math.round(centerPixel.b + (centerPixel.b - avgPixel.b) * sharpenAmount);
            
            // 限制在0-255范围内
            r = Math.max(0, Math.min(255, r));
            g = Math.max(0, Math.min(255, g));
            b = Math.max(0, Math.min(255, b));
            
            imageData.data[originalIdx] = r;
            imageData.data[originalIdx + 1] = g;
            imageData.data[originalIdx + 2] = b;
        }
    }
}

// 边缘优化
function optimizeEdges(imageData, selection) {
    const width = imageData.width;
    const height = imageData.height;
    const edgeWidth = 4;
    
    for (let y = 0; y < selection.height; y++) {
        for (let x = 0; x < selection.width; x++) {
            const canvasX = selection.x + x;
            const canvasY = selection.y + y;
            
            // 检查是否在边缘区域
            const isEdge = x < edgeWidth || x >= selection.width - edgeWidth ||
                          y < edgeWidth || y >= selection.height - edgeWidth;
            
            if (isEdge) {
                const originalIdx = (canvasY * width + canvasX) * 4;
                const gradient = calculateGradient(imageData, canvasX, canvasY);
                const edgeStrength = Math.sqrt(gradient.dx * gradient.dx + gradient.dy * gradient.dy);
                
                // 强边缘保留，弱边缘平滑
                if (edgeStrength < 30) {
                    const avgPixel = getAveragePixel(imageData, canvasX, canvasY, 2);
                    imageData.data[originalIdx] = Math.round(avgPixel.r);
                    imageData.data[originalIdx + 1] = Math.round(avgPixel.g);
                    imageData.data[originalIdx + 2] = Math.round(avgPixel.b);
                }
            }
        }
    }
}

// 颜色校正
function colorCorrection(imageData, selection) {
    const width = imageData.width;
    const height = imageData.height;
    
    // 计算全局颜色统计
    let globalR = 0, globalG = 0, globalB = 0, globalCount = 0;
    
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            // 排除水印区域
            if (x >= selection.x && x < selection.x + selection.width &&
                y >= selection.y && y < selection.y + selection.height) {
                continue;
            }
            
            const idx = (y * width + x) * 4;
            globalR += imageData.data[idx];
            globalG += imageData.data[idx + 1];
            globalB += imageData.data[idx + 2];
            globalCount++;
        }
    }
    
    if (globalCount > 0) {
        globalR /= globalCount;
        globalG /= globalCount;
        globalB /= globalCount;
        
        // 计算水印区域的颜色统计
        let watermarkR = 0, watermarkG = 0, watermarkB = 0, watermarkCount = 0;
        
        for (let y = 0; y < selection.height; y++) {
            for (let x = 0; x < selection.width; x++) {
                const canvasX = selection.x + x;
                const canvasY = selection.y + y;
                const idx = (canvasY * width + canvasX) * 4;
                watermarkR += imageData.data[idx];
                watermarkG += imageData.data[idx + 1];
                watermarkB += imageData.data[idx + 2];
                watermarkCount++;
            }
        }
        
        if (watermarkCount > 0) {
            watermarkR /= watermarkCount;
            watermarkG /= watermarkCount;
            watermarkB /= watermarkCount;
            
            // 计算颜色校正因子
            const rFactor = globalR / (watermarkR || 1);
            const gFactor = globalG / (watermarkG || 1);
            const bFactor = globalB / (watermarkB || 1);
            
            // 应用颜色校正
            for (let y = 0; y < selection.height; y++) {
                for (let x = 0; x < selection.width; x++) {
                    const canvasX = selection.x + x;
                    const canvasY = selection.y + y;
                    const idx = (canvasY * width + canvasX) * 4;
                    
                    imageData.data[idx] = Math.round(imageData.data[idx] * rFactor * 0.8 + imageData.data[idx] * 0.2);
                    imageData.data[idx + 1] = Math.round(imageData.data[idx + 1] * gFactor * 0.8 + imageData.data[idx + 1] * 0.2);
                    imageData.data[idx + 2] = Math.round(imageData.data[idx + 2] * bFactor * 0.8 + imageData.data[idx + 2] * 0.2);
                }
            }
        }
    }
}

// 获取周围像素的平均值
function getAveragePixel(imageData, x, y, radius) {
    const width = imageData.width;
    const height = imageData.height;
    
    let r = 0, g = 0, b = 0, count = 0;
    
    for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                const idx = (ny * width + nx) * 4;
                r += imageData.data[idx];
                g += imageData.data[idx + 1];
                b += imageData.data[idx + 2];
                count++;
            }
        }
    }
    
    return count > 0 ? { r: r / count, g: g / count, b: b / count } : { r: 0, g: 0, b: 0 };
}

// 保存历史记录
function saveHistory() {
    if (!currentImage) return;
    
    // 创建图片数据的副本
    const copy = originalCtx.createImageData(currentImage.width, currentImage.height);
    copy.data.set(currentImage.data);
    
    history.push(copy);
    
    // 限制历史记录数量
    if (history.length > 10) {
        history.shift();
    }
}

// 撤销
function undo() {
    if (history.length === 0) {
        alert('没有可撤销的操作！');
        return;
    }
    
    // 恢复上一个状态
    currentImage = history.pop();
    resultCtx.putImageData(currentImage, 0, 0);
}

// 重置
function reset() {
    if (!originalImage) return;
    
    // 重置为原始图片
    currentImage = originalCtx.createImageData(originalImage.width, originalImage.height);
    currentImage.data.set(originalImage.data);
    
    // 清空结果画布
    resultCtx.clearRect(0, 0, resultCanvas.width, resultCanvas.height);
    
    // 清空历史记录
    history = [];
    
    // 重置选择
    selection = null;
    selectionBox.style.display = 'none';
}

// 下载图片
function downloadImage() {
    if (!currentImage) return;
    
    // 创建下载链接
    const link = document.createElement('a');
    link.download = 'watermark_removed.png';
    link.href = resultCanvas.toDataURL('image/png');
    link.click();
}

// 初始化应用
init();