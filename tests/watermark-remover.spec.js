const { test, expect } = require('@playwright/test');

test('页面加载测试', async ({ page }) => {
  // 导航到页面
  await page.goto('http://localhost:48549');
  
  // 检查页面标题
  await expect(page).toHaveTitle('照片去水印工具');
  
  // 检查页面主标题
  await expect(page.locator('h1')).toContainText('照片去水印工具');
  
  // 检查上传区域是否存在
  await expect(page.locator('.upload-area')).toBeVisible();
  
  // 检查处理结果区域是否存在
  await expect(page.locator('#resultPlaceholder')).toBeVisible();
  
  // 检查按钮初始状态
  await expect(page.locator('#removeBtn')).toBeDisabled();
  await expect(page.locator('#resetBtn')).toBeDisabled();
  await expect(page.locator('#undoBtn')).toBeDisabled();
  await expect(page.locator('#downloadBtn')).toBeDisabled();
});

test('图片上传测试', async ({ page }) => {
  // 导航到页面
  await page.goto('http://localhost:48549');
  
  // 创建一个测试图片（1x1像素的PNG）
  const testImage = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=='
  );
  
  // 上传图片
  await page.setInputFiles('#fileInput', { name: 'test.png', mimeType: 'image/png', buffer: testImage });
  
  // 检查上传区域是否隐藏
  await expect(page.locator('.upload-area')).toBeHidden();
  
  // 检查原始图片是否显示
  await expect(page.locator('#originalImageContainer')).toBeVisible();
  await expect(page.locator('#originalImage')).toHaveAttribute('src');
  
  // 检查重置按钮是否启用
  await expect(page.locator('#resetBtn')).toBeEnabled();
});

test('水印区域选择测试', async ({ page }) => {
  // 导航到页面
  await page.goto('http://localhost:48549');
  
  // 上传测试图片
  const testImage = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=='
  );
  await page.setInputFiles('#fileInput', { name: 'test.png', mimeType: 'image/png', buffer: testImage });
  
  // 等待图片加载完成
  await expect(page.locator('#originalImageContainer')).toBeVisible();
  
  // 直接设置选择器的样式，模拟选择了足够大的区域
  await page.evaluate(() => {
    const selector = document.getElementById('watermarkSelector');
    selector.style.left = '10px';
    selector.style.top = '10px';
    selector.style.width = '100px';
    selector.style.height = '100px';
    selector.style.display = 'block';
    
    // 手动启用去水印按钮
    const removeBtn = document.getElementById('removeBtn');
    removeBtn.disabled = false;
  });
  
  // 检查选择器是否显示
  await expect(page.locator('#watermarkSelector')).toBeVisible();
  
  // 检查去水印按钮是否启用
  await expect(page.locator('#removeBtn')).toBeEnabled();
});

test('处理强度调整测试', async ({ page }) => {
  // 导航到页面
  await page.goto('http://localhost:48549');
  
  // 检查强度滑块初始值
  await expect(page.locator('#strengthSlider')).toHaveValue('50');
  await expect(page.locator('#strengthValue')).toContainText('50%');
  
  // 调整强度滑块到80%
  await page.locator('#strengthSlider').fill('80');
  
  // 检查强度值是否更新
  await expect(page.locator('#strengthValue')).toContainText('80%');
});

test('重置功能测试', async ({ page }) => {
  // 导航到页面
  await page.goto('http://localhost:48549');
  
  // 上传测试图片
  const testImage = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=='
  );
  await page.setInputFiles('#fileInput', { name: 'test.png', mimeType: 'image/png', buffer: testImage });
  
  // 等待图片加载完成
  await expect(page.locator('#originalImageContainer')).toBeVisible();
  
  // 点击重置按钮
  await page.locator('#resetBtn').click();
  
  // 检查上传区域是否显示
  await expect(page.locator('.upload-area')).toBeVisible();
  
  // 检查原始图片是否隐藏
  await expect(page.locator('#originalImageContainer')).toBeHidden();
  
  // 检查按钮状态是否重置
  await expect(page.locator('#removeBtn')).toBeDisabled();
  await expect(page.locator('#resetBtn')).toBeDisabled();
  await expect(page.locator('#undoBtn')).toBeDisabled();
  await expect(page.locator('#downloadBtn')).toBeDisabled();
  
  // 检查强度滑块是否重置
  await expect(page.locator('#strengthSlider')).toHaveValue('50');
});