// 全局变量
let originalImage = null;
let previewCanvas = null;
let previewContext = null;
let resultCanvas = null;
let resultContext = null;
let selectionBox = null;
let isDrawing = false;
let startX = 0;
let startY = 0;
let currentX = 0;
let currentY = 0;
let watermarkAreas = [];
let history = [];
let intensity = 5;

// 初始化
window.addEventListener('DOMContentLoaded', () => {
    initElements();
    initEventListeners();
});

// 初始化元素
function initElements() {
    previewCanvas = document.getElementById('previewCanvas');
    previewContext = previewCanvas.getContext('2d');
    resultCanvas = document.getElementById('resultCanvas');
    resultContext = resultCanvas.getContext('2d');
    selectionBox = document.getElementById('selectionBox');
}

// 初始化事件监听器
function initEventListeners() {
    // 上传区域事件
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');

    uploadArea.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileSelect);

    // 拖拽事件
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFile(files[0]);
        }
    });

    // 工具按钮事件
    document.getElementById('watermarkTool').addEventListener('click', toggleWatermarkTool);

    // 操作按钮事件
    document.getElementById('removeBtn').addEventListener('click', removeWatermark);
    document.getElementById('undoBtn').addEventListener('click', undo);
    document.getElementById('resetBtn').addEventListener('click', reset);
    document.getElementById('downloadBtn').addEventListener('click', downloadResult);

    // 强度滑块事件
    const intensitySlider = document.getElementById('intensitySlider');
    const intensityValue = document.getElementById('intensityValue');

    intensitySlider.addEventListener('input', (e) => {
        intensity = parseInt(e.target.value);
        intensityValue.textContent = intensity;
    });

    // 画布事件
    previewCanvas.addEventListener('mousedown', handleMouseDown);
    previewCanvas.addEventListener('mousemove', handleMouseMove);
    previewCanvas.addEventListener('mouseup', handleMouseUp);
    previewCanvas.addEventListener('mouseleave', handleMouseUp);

    // 触摸事件
    previewCanvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    previewCanvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    previewCanvas.addEventListener('touchend', handleTouchEnd, { passive: false });
}

// 处理文件选择
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
}

// 处理文件
function handleFile(file) {
    // 检查文件类型
    if (!file.type.startsWith('image/')) {
        alert('请选择图片文件');
        return;
    }

    // 检查文件大小 (10MB)
    if (file.size > 10 * 1024 * 1024) {
        alert('文件大小不能超过 10MB');
        return;
    }

    // 读取文件
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            originalImage = img;
            displayImage();
            showEditSection();
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// 显示图片
function displayImage() {
    // 设置画布尺寸
    const maxWidth = 800;
    const maxHeight = 600;
    let width = originalImage.width;
    let height = originalImage.height;

    // 缩放图片以适应画布
    if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width *= ratio;
        height *= ratio;
    }

    previewCanvas.width = width;
    previewCanvas.height = height;
    resultCanvas.width = width;
    resultCanvas.height = height;

    // 绘制图片
    previewContext.clearRect(0, 0, width, height);
    previewContext.drawImage(originalImage, 0, 0, width, height);
}

// 显示编辑区域
function showEditSection() {
    document.getElementById('editSection').style.display = 'block';
    document.getElementById('resultSection').style.display = 'none';
    document.getElementById('downloadBtn').style.display = 'none';
}

// 切换水印工具
function toggleWatermarkTool() {
    // 移除工具按钮的状态检查，让用户可以直接在图片上划定水印区域
    // 保留这个函数是为了保持按钮的点击反馈
    const btn = document.getElementById('watermarkTool');
    btn.classList.toggle('active');
}

// 处理鼠标按下事件
function handleMouseDown(e) {
    // 移除工具按钮的状态检查，让用户可以直接在图片上划定水印区域
    isDrawing = true;
    const rect = previewCanvas.getBoundingClientRect();
    startX = e.clientX - rect.left;
    startY = e.clientY - rect.top;
}

// 处理鼠标移动事件
function handleMouseMove(e) {
    if (!isDrawing) {
        return;
    }

    const rect = previewCanvas.getBoundingClientRect();
    currentX = e.clientX - rect.left;
    currentY = e.clientY - rect.top;

    updateSelectionBox();
}

// 处理鼠标释放事件
function handleMouseUp(e) {
    if (!isDrawing) {
        return;
    }

    isDrawing = false;

    // 计算选区的位置和大小
    const x = Math.min(startX, currentX);
    const y = Math.min(startY, currentY);
    const width = Math.abs(currentX - startX);
    const height = Math.abs(currentY - startY);

    // 确保选区是有效的（最小10x10像素）
    if (width > 10 && height > 10) {
        // 保存历史
        saveHistory();

        // 添加水印区域
        const area = {
            x: x,
            y: y,
            width: width,
            height: height
        };
        watermarkAreas.push(area);

        // 绘制选区
        drawSelectionBox(area);

        // 启用撤销按钮
        document.getElementById('undoBtn').disabled = false;
    }

    // 隐藏临时选区
    selectionBox.style.display = 'none';
}

// 处理触摸开始事件
function handleTouchStart(e) {
    e.preventDefault();
    // 移除工具按钮的状态检查，让用户可以直接在图片上划定水印区域
    isDrawing = true;
    const rect = previewCanvas.getBoundingClientRect();
    const touch = e.touches[0];
    startX = touch.clientX - rect.left;
    startY = touch.clientY - rect.top;
}

// 处理触摸移动事件
function handleTouchMove(e) {
    e.preventDefault();
    if (!isDrawing) {
        return;
    }

    const rect = previewCanvas.getBoundingClientRect();
    const touch = e.touches[0];
    currentX = touch.clientX - rect.left;
    currentY = touch.clientY - rect.top;

    updateSelectionBox();
}

// 处理触摸结束事件
function handleTouchEnd(e) {
    e.preventDefault();
    handleMouseUp(e);
}

// 更新选区框
function updateSelectionBox() {
    // 计算选区的位置和大小
    const x = Math.min(startX, currentX);
    const y = Math.min(startY, currentY);
    const width = Math.abs(currentX - startX);
    const height = Math.abs(currentY - startY);

    // 更新选择框的样式
    selectionBox.style.left = x + 'px';
    selectionBox.style.top = y + 'px';
    selectionBox.style.width = width + 'px';
    selectionBox.style.height = height + 'px';
    selectionBox.style.display = 'block';
}

// 绘制选区框
function drawSelectionBox(area) {
    // 绘制选框边框
    previewContext.strokeStyle = '#4f46e5';
    previewContext.lineWidth = 2;
    previewContext.setLineDash([5, 5]);
    previewContext.strokeRect(area.x, area.y, area.width, area.height);
    previewContext.setLineDash([]);

    // 绘制选框填充
    previewContext.fillStyle = 'rgba(79, 70, 229, 0.1)';
    previewContext.fillRect(area.x, area.y, area.width, area.height);
}

// 去除水印
function removeWatermark() {
    if (watermarkAreas.length === 0) {
        alert('请先标记水印区域');
        return;
    }

    // 复制原始图像到结果画布
    resultContext.drawImage(originalImage, 0, 0, resultCanvas.width, resultCanvas.height);

    // 模拟去水印处理
    applyWatermarkRemoval();

    // 显示结果
    showResult();
}

// 模拟去水印处理
function applyWatermarkRemoval() {
    // 对于每个水印区域，进行简单的模糊处理
    watermarkAreas.forEach(area => {
        // 获取水印区域的图像数据
        const imageData = resultContext.getImageData(area.x, area.y, area.width, area.height);
        const data = imageData.data;

        // 简单的平均模糊算法
        const blurRadius = Math.floor(intensity / 2); // 模糊半径与强度相关
        
        // 为了简化，这里只进行简单的像素值平均
        for (let y = 0; y < area.height; y++) {
            for (let x = 0; x < area.width; x++) {
                let r = 0, g = 0, b = 0;
                let count = 0;

                // 计算周围像素的平均值
                for (let dy = -blurRadius; dy <= blurRadius; dy++) {
                    for (let dx = -blurRadius; dx <= blurRadius; dx++) {
                        const nx = x + dx;
                        const ny = y + dy;

                        if (nx >= 0 && nx < area.width && ny >= 0 && ny < area.height) {
                            const index = (ny * area.width + nx) * 4;
                            r += data[index];
                            g += data[index + 1];
                            b += data[index + 2];
                            count++;
                        }
                    }
                }

                // 设置模糊后的像素值
                const index = (y * area.width + x) * 4;
                data[index] = r / count;
                data[index + 1] = g / count;
                data[index + 2] = b / count;
                // 保持 alpha 通道不变
            }
        }

        // 将处理后的图像数据放回画布
        resultContext.putImageData(imageData, area.x, area.y);
    });
}

// 显示结果
function showResult() {
    document.getElementById('resultSection').style.display = 'block';
    document.getElementById('downloadBtn').style.display = 'inline-flex';
}

// 撤销操作
function undo() {
    if (history.length > 0) {
        // 恢复上一个状态
        const lastState = history.pop();
        watermarkAreas = lastState.watermarkAreas;

        // 重新绘制图片
        displayImage();

        // 重新绘制所有选区
        watermarkAreas.forEach(area => drawSelectionBox(area));

        // 禁用撤销按钮如果没有历史记录
        document.getElementById('undoBtn').disabled = history.length === 0;

        // 隐藏结果
        document.getElementById('resultSection').style.display = 'none';
        document.getElementById('downloadBtn').style.display = 'none';
    }
}

// 保存历史
function saveHistory() {
    // 保存当前的水印区域状态
    history.push({
        watermarkAreas: [...watermarkAreas] // 克隆数组
    });

    // 限制历史记录的数量
    if (history.length > 10) {
        history.shift();
    }
}

// 重置
function reset() {
    if (confirm('确定要重置所有操作吗？')) {
        // 清空所有数据
        originalImage = null;
        watermarkAreas = [];
        history = [];
        intensity = 5;

        // 重置UI
        document.getElementById('editSection').style.display = 'none';
        document.getElementById('resultSection').style.display = 'none';
        document.getElementById('downloadBtn').style.display = 'none';
        document.getElementById('undoBtn').disabled = true;
        document.getElementById('intensitySlider').value = 5;
        document.getElementById('intensityValue').textContent = 5;
        document.getElementById('watermarkTool').classList.remove('active');

        // 清空文件输入
        document.getElementById('fileInput').value = '';
    }
}

// 下载结果
function downloadResult() {
    // 将Canvas转换为Blob
    resultCanvas.toBlob((blob) => {
        // 创建下载链接
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'watermark_removed.png';

        // 触发下载
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        // 释放URL对象
        URL.revokeObjectURL(url);
    }, 'image/png');
}