// Main application entry point
class ImageCompressorApp {
    constructor() {
        this.files = [];
        this.results = [];
        this.settings = {
            quality: 0.8,
            maxWidth: null,
            maxHeight: null,
            outputFormat: 'auto',
            maintainAspectRatio: true,
            stripMetadata: false,
            progressiveJPEG: true,
            maxFileSize: 100 * 1024 * 1024, // 100MB
            workerCount: 2,
            debugMode: false
        };
        this.isProcessing = false;
        this.currentTheme = localStorage.getItem('theme') || 'light';
        
        this.init();
    }

    async init() {
        try {
            // Initialize theme
            this.applyTheme();
            
            // Wait for DOM to be ready
            if (document.readyState === 'loading') {
                await new Promise(resolve => {
                    document.addEventListener('DOMContentLoaded', resolve);
                });
            }

            // Initialize components
            await this.initializeComponents();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Load saved settings
            this.loadSettings();
            
            // Hide loading screen and show app
            this.hideLoadingScreen();
            
            console.log('Image Compressor App initialized successfully');
        } catch (error) {
            console.error('Failed to initialize app:', error);
            this.showError('应用程序初始化失败: ' + error.message);
        }
    }

    async initializeComponents() {
        // Wait for all components to be available
        const components = ['BrowserDetect', 'MemoryMonitor', 'FileValidator', 'CoreEngine'];
        for (const component of components) {
            if (!window[component]) {
                throw new Error(`${component} component not loaded`);
            }
        }

        // Initialize browser capabilities
        if (window.BrowserDetect) {
            const capabilities = window.BrowserDetect.getCapabilities();
            this.updateBrowserSupportInfo(capabilities);
            
            if (this.settings.debugMode) {
                window.BrowserDetect.log();
            }
        }

        // Setup memory monitoring
        if (window.MemoryMonitor) {
            window.MemoryMonitor.onWarning((data) => {
                console.warn('Memory warning:', data);
                this.showWarning('内存使用率较高，建议减少处理文件数量');
            });

            window.MemoryMonitor.onCritical((data) => {
                console.error('Memory critical:', data);
                this.showError('内存不足，正在尝试释放资源');
                window.MemoryMonitor.emergencyCleanup();
            });
        }

        // Update UI based on capabilities
        this.updateUIForCapabilities();
    }

    setupEventListeners() {
        // File upload
        const fileInput = document.getElementById('file-input');
        const uploadArea = document.getElementById('upload-area');
        const pasteBtn = document.getElementById('paste-btn');

        if (fileInput) {
            fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        }

        if (uploadArea) {
            uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
            uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
            uploadArea.addEventListener('drop', (e) => this.handleDrop(e));
            uploadArea.addEventListener('click', () => fileInput?.click());
        }

        if (pasteBtn) {
            pasteBtn.addEventListener('click', () => this.handlePaste());
        }

        // Settings controls
        this.setupSettingsControls();

        // Action buttons
        this.setupActionButtons();

        // Theme toggle
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => this.toggleTheme());
        }

        // Modal controls
        this.setupModalControls();

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));

        // Cleanup on page unload
        window.addEventListener('beforeunload', () => this.cleanup());
    }

    setupSettingsControls() {
        // Quality slider
        const qualitySlider = document.getElementById('quality-slider');
        const qualityValue = document.getElementById('quality-value');
        
        if (qualitySlider && qualityValue) {
            qualitySlider.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value);
                this.settings.quality = value;
                qualityValue.textContent = Math.round(value * 100) + '%';
            });
        }

        // Size preset
        const sizePreset = document.getElementById('size-preset');
        const customSize = document.getElementById('custom-size');
        
        if (sizePreset) {
            sizePreset.addEventListener('change', (e) => {
                const value = e.target.value;
                if (value === 'custom') {
                    customSize?.classList.remove('hidden');
                } else {
                    customSize?.classList.add('hidden');
                    if (value === 'original') {
                        this.settings.maxWidth = null;
                        this.settings.maxHeight = null;
                    } else {
                        const [width, height] = value.split('x').map(Number);
                        this.settings.maxWidth = width;
                        this.settings.maxHeight = height;
                    }
                }
            });
        }

        // Custom size inputs
        const widthInput = document.getElementById('width-input');
        const heightInput = document.getElementById('height-input');
        
        if (widthInput) {
            widthInput.addEventListener('change', (e) => {
                this.settings.maxWidth = parseInt(e.target.value) || null;
            });
        }
        
        if (heightInput) {
            heightInput.addEventListener('change', (e) => {
                this.settings.maxHeight = parseInt(e.target.value) || null;
            });
        }

        // Format select
        const formatSelect = document.getElementById('format-select');
        if (formatSelect) {
            formatSelect.addEventListener('change', (e) => {
                this.settings.outputFormat = e.target.value;
            });
        }

        // Checkboxes
        const maintainAspectRatio = document.getElementById('maintain-aspect-ratio');
        const stripMetadata = document.getElementById('strip-metadata');
        const progressiveJPEG = document.getElementById('progressive-jpeg');

        if (maintainAspectRatio) {
            maintainAspectRatio.addEventListener('change', (e) => {
                this.settings.maintainAspectRatio = e.target.checked;
            });
        }

        if (stripMetadata) {
            stripMetadata.addEventListener('change', (e) => {
                this.settings.stripMetadata = e.target.checked;
            });
        }

        if (progressiveJPEG) {
            progressiveJPEG.addEventListener('change', (e) => {
                this.settings.progressiveJPEG = e.target.checked;
            });
        }
    }

    setupActionButtons() {
        // Compress all
        const compressAllBtn = document.getElementById('compress-all-btn');
        if (compressAllBtn) {
            compressAllBtn.addEventListener('click', () => this.compressAll());
        }

        // Clear all
        const clearAllBtn = document.getElementById('clear-all-btn');
        if (clearAllBtn) {
            clearAllBtn.addEventListener('click', () => this.clearAll());
        }

        // Download all
        const downloadAllBtn = document.getElementById('download-all-btn');
        if (downloadAllBtn) {
            downloadAllBtn.addEventListener('click', () => this.downloadAll());
        }

        // New compression
        const newCompressionBtn = document.getElementById('new-compression-btn');
        if (newCompressionBtn) {
            newCompressionBtn.addEventListener('click', () => this.startNewCompression());
        }

        // Settings button
        const settingsBtn = document.getElementById('settings-btn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => this.showModal('settings-modal'));
        }

        // About and Help buttons
        const aboutBtn = document.getElementById('about-btn');
        const helpBtn = document.getElementById('help-btn');
        
        if (aboutBtn) {
            aboutBtn.addEventListener('click', () => this.showModal('about-modal'));
        }
        
        if (helpBtn) {
            helpBtn.addEventListener('click', () => this.showModal('help-modal'));
        }
    }

    setupModalControls() {
        // Modal close buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modalId = e.target.getAttribute('data-modal');
                if (modalId) {
                    this.hideModal(modalId);
                }
            });
        });

        // Click outside to close
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.add('hidden');
                }
            });
        });

        // Save settings button
        const saveSettingsBtn = document.getElementById('save-settings-btn');
        if (saveSettingsBtn) {
            saveSettingsBtn.addEventListener('click', () => this.saveAdvancedSettings());
        }

        // Cancel compression button
        const cancelCompressionBtn = document.getElementById('cancel-compression-btn');
        if (cancelCompressionBtn) {
            cancelCompressionBtn.addEventListener('click', () => this.cancelCompression());
        }
    }

    async handleFileSelect(event) {
        const files = Array.from(event.target.files);
        await this.addFiles(files);
    }

    handleDragOver(event) {
        event.preventDefault();
        event.currentTarget.classList.add('drag-over');
    }

    handleDragLeave(event) {
        event.preventDefault();
        event.currentTarget.classList.remove('drag-over');
    }

    async handleDrop(event) {
        event.preventDefault();
        event.currentTarget.classList.remove('drag-over');
        
        const files = Array.from(event.dataTransfer.files);
        await this.addFiles(files);
    }

    async handlePaste() {
        try {
            if (!navigator.clipboard || !navigator.clipboard.read) {
                throw new Error('剪贴板功能不支持');
            }

            const items = await navigator.clipboard.read();
            const files = [];

            for (const item of items) {
                for (const type of item.types) {
                    if (type.startsWith('image/')) {
                        const blob = await item.getType(type);
                        const file = new File([blob], `pasted-image.${type.split('/')[1]}`, { type });
                        files.push(file);
                    }
                }
            }

            if (files.length > 0) {
                await this.addFiles(files);
            } else {
                this.showWarning('剪贴板中没有图片文件');
            }
        } catch (error) {
            console.error('Paste failed:', error);
            this.showError('粘贴失败: ' + error.message);
        }
    }

    async addFiles(files) {
        if (files.length === 0) return;

        try {
            // Validate files
            const validationResults = await window.FileValidator.validateMultipleFiles(files);
            
            // Filter valid files
            const validFiles = [];
            const errors = [];

            validationResults.forEach((result, index) => {
                if (result.isValid) {
                    validFiles.push({
                        file: files[index],
                        validation: result,
                        id: Date.now() + index,
                        status: 'pending'
                    });
                } else {
                    errors.push(`${files[index].name}: ${result.errors.join(', ')}`);
                }
            });

            // Add valid files
            this.files.push(...validFiles);

            // Show errors if any
            if (errors.length > 0) {
                this.showError('部分文件无效:\n' + errors.join('\n'));
            }

            // Update UI
            this.updateFilesUI();
            this.showSection('settings-section');
            this.showSection('files-section');

            console.log(`Added ${validFiles.length} valid files`);
        } catch (error) {
            console.error('Failed to add files:', error);
            this.showError('添加文件失败: ' + error.message);
        }
    }

    async compressAll() {
        if (this.files.length === 0) {
            this.showWarning('请先选择要压缩的文件');
            return;
        }

        if (this.isProcessing) {
            this.showWarning('正在处理中，请等待完成');
            return;
        }

        try {
            this.isProcessing = true;
            this.results = [];
            
            // Show progress modal
            this.showModal('progress-modal');
            this.updateProgress(0, this.files.length, '准备压缩...');

            // Process files
            for (let i = 0; i < this.files.length; i++) {
                if (!this.isProcessing) break; // Check for cancellation

                const fileItem = this.files[i];
                const fileName = fileItem.file.name;
                
                this.updateProgress(i, this.files.length, `正在处理: ${fileName}`);
                fileItem.status = 'processing';
                this.updateFileItemUI(fileItem.id);

                try {
                    const result = await window.CoreEngine.compressImage(fileItem.file, this.settings);
                    
                    fileItem.status = 'completed';
                    fileItem.result = result;
                    this.results.push({
                        original: fileItem,
                        compressed: result
                    });

                } catch (error) {
                    console.error(`Failed to compress ${fileName}:`, error);
                    fileItem.status = 'error';
                    fileItem.error = error.message;
                }

                this.updateFileItemUI(fileItem.id);
            }

            // Hide progress modal
            this.hideModal('progress-modal');
            
            // Show results
            this.showResults();
            
        } catch (error) {
            console.error('Compression failed:', error);
            this.showError('压缩过程中出现错误: ' + error.message);
        } finally {
            this.isProcessing = false;
        }
    }

    updateProgress(current, total, message) {
        const progressText = document.getElementById('progress-text');
        const progressFill = document.getElementById('progress-fill');
        const currentFileSpan = document.getElementById('current-file');

        if (progressText) {
            progressText.textContent = `${current} / ${total}`;
        }

        if (progressFill) {
            const percent = total > 0 ? (current / total) * 100 : 0;
            progressFill.style.width = `${percent}%`;
        }

        if (currentFileSpan && message) {
            currentFileSpan.textContent = message;
        }
    }

    showResults() {
        if (this.results.length === 0) return;

        // Calculate statistics
        let totalOriginalSize = 0;
        let totalCompressedSize = 0;
        let successCount = 0;

        this.results.forEach(result => {
            totalOriginalSize += result.compressed.originalSize;
            totalCompressedSize += result.compressed.compressedSize;
            successCount++;
        });

        const totalSavings = totalOriginalSize - totalCompressedSize;
        const averageReduction = totalOriginalSize > 0 ? (totalSavings / totalOriginalSize) * 100 : 0;

        // Update summary
        this.updateResultsSummary({
            processedCount: successCount,
            totalFiles: this.files.length,
            originalSize: totalOriginalSize,
            compressedSize: totalCompressedSize,
            savings: totalSavings,
            reduction: averageReduction
        });

        // Update results list
        this.updateResultsList();

        // Show results section
        this.showSection('results-section');

        // Show download button if applicable
        const downloadAllBtn = document.getElementById('download-all-btn');
        if (downloadAllBtn && this.results.length > 1) {
            downloadAllBtn.classList.remove('hidden');
        }
    }

    updateResultsSummary(stats) {
        const summaryDiv = document.getElementById('results-summary');
        if (!summaryDiv) return;

        summaryDiv.innerHTML = `
            <h4>压缩完成</h4>
            <div class="results-stats">
                <div class="stat-item">
                    <div class="stat-value">${stats.processedCount}</div>
                    <div class="stat-label">处理成功</div>
                </div>
                <div class="stat-item">
                    <div class="stat-value">${this.formatFileSize(stats.savings)}</div>
                    <div class="stat-label">节省空间</div>
                </div>
                <div class="stat-item">
                    <div class="stat-value">${stats.reduction.toFixed(1)}%</div>
                    <div class="stat-label">平均压缩率</div>
                </div>
            </div>
        `;
    }

    updateResultsList() {
        const resultsListDiv = document.getElementById('results-list');
        if (!resultsListDiv) return;

        resultsListDiv.innerHTML = '';

        this.results.forEach((result, index) => {
            const resultItem = this.createResultItem(result, index);
            resultsListDiv.appendChild(resultItem);
        });
    }

    createResultItem(result, index) {
        const div = document.createElement('div');
        div.className = 'result-item';

        const originalSize = result.compressed.originalSize;
        const compressedSize = result.compressed.compressedSize;
        const reduction = ((originalSize - compressedSize) / originalSize * 100).toFixed(1);

        div.innerHTML = `
            <div class="file-header">
                <div class="file-info">
                    <div class="file-name">${result.original.file.name}</div>
                    <div class="file-details">
                        ${result.compressed.originalDimensions.width} × ${result.compressed.originalDimensions.height} → 
                        ${result.compressed.dimensions.width} × ${result.compressed.dimensions.height}
                    </div>
                </div>
                <div class="file-actions">
                    <button class="btn btn-primary btn-download" data-index="${index}">下载</button>
                </div>
            </div>
            <div class="result-comparison">
                <div class="original-info">
                    <h5>原文件</h5>
                    <p>大小: ${this.formatFileSize(originalSize)}</p>
                    <p>格式: ${result.original.file.type}</p>
                </div>
                <div class="compressed-info">
                    <h5>压缩后</h5>
                    <p>大小: ${this.formatFileSize(compressedSize)}</p>
                    <p>格式: ${result.compressed.outputFormat}</p>
                    <p>压缩率: ${reduction}%</p>
                </div>
            </div>
        `;

        // Add download event listener
        const downloadBtn = div.querySelector('.btn-download');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', () => this.downloadSingle(index));
        }

        return div;
    }

    async downloadSingle(index) {
        const result = this.results[index];
        if (!result) return;

        try {
            const blob = result.compressed.blob;
            const originalName = result.original.file.name;
            const extension = this.getExtensionFromMimeType(result.compressed.outputFormat);
            const filename = this.changeFileExtension(originalName, extension);

            if (window.BlobUtils) {
                window.BlobUtils.downloadBlob(blob, filename);
            } else {
                // Fallback download method
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }

            console.log(`Downloaded: ${filename}`);
        } catch (error) {
            console.error('Download failed:', error);
            this.showError('下载失败: ' + error.message);
        }
    }

    async downloadAll() {
        if (this.results.length === 0) return;

        try {
            if (typeof JSZip === 'undefined') {
                throw new Error('批量下载功能需要 JSZip 库支持');
            }

            const zip = new JSZip();
            
            // Add all compressed files to zip
            this.results.forEach((result, index) => {
                const blob = result.compressed.blob;
                const originalName = result.original.file.name;
                const extension = this.getExtensionFromMimeType(result.compressed.outputFormat);
                const filename = this.changeFileExtension(originalName, extension);
                
                zip.file(filename, blob);
            });

            // Generate zip file
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const filename = `compressed-images-${new Date().toISOString().slice(0, 10)}.zip`;

            // Download zip file
            if (window.BlobUtils) {
                window.BlobUtils.downloadBlob(zipBlob, filename);
            } else {
                const url = URL.createObjectURL(zipBlob);
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }

            console.log(`Downloaded batch: ${filename}`);
        } catch (error) {
            console.error('Batch download failed:', error);
            this.showError('批量下载失败: ' + error.message);
        }
    }

    clearAll() {
        if (this.isProcessing) {
            this.showWarning('正在处理中，无法清空列表');
            return;
        }

        this.files = [];
        this.results = [];
        
        this.updateFilesUI();
        this.hideSection('settings-section');
        this.hideSection('files-section');
        this.hideSection('results-section');

        // Reset file input
        const fileInput = document.getElementById('file-input');
        if (fileInput) {
            fileInput.value = '';
        }

        // Clean up blob URLs
        if (window.URLManager) {
            window.URLManager.revokeAll();
        }

        console.log('Cleared all files');
    }

    startNewCompression() {
        this.clearAll();
        this.hideSection('results-section');
    }

    cancelCompression() {
        this.isProcessing = false;
        this.hideModal('progress-modal');
        console.log('Compression cancelled');
    }

    updateFilesUI() {
        const filesCount = document.getElementById('files-count');
        const filesList = document.getElementById('files-list');
        const batchActions = document.getElementById('batch-actions');

        if (filesCount) {
            filesCount.textContent = this.files.length;
        }

        if (filesList) {
            filesList.innerHTML = '';
            this.files.forEach(fileItem => {
                const element = this.createFileItem(fileItem);
                filesList.appendChild(element);
            });
        }

        if (batchActions) {
            if (this.files.length > 0) {
                batchActions.classList.remove('hidden');
            } else {
                batchActions.classList.add('hidden');
            }
        }
    }

    createFileItem(fileItem) {
        const div = document.createElement('div');
        div.className = 'file-item';
        div.setAttribute('data-id', fileItem.id);

        const file = fileItem.file;
        const validation = fileItem.validation;

        div.innerHTML = `
            <div class="file-header">
                <div class="file-info">
                    <div class="file-name">${file.name}</div>
                    <div class="file-details">
                        ${this.formatFileSize(file.size)} | ${file.type}
                        <span class="status status-${fileItem.status}">${this.getStatusText(fileItem.status)}</span>
                    </div>
                </div>
                <div class="file-actions">
                    <button class="btn btn-secondary btn-remove" data-id="${fileItem.id}">移除</button>
                </div>
            </div>
            ${validation.warnings.length > 0 ? `
                <div class="file-warnings">
                    ${validation.warnings.map(warning => `<p class="warning">${warning}</p>`).join('')}
                </div>
            ` : ''}
        `;

        // Add remove event listener
        const removeBtn = div.querySelector('.btn-remove');
        if (removeBtn) {
            removeBtn.addEventListener('click', () => this.removeFile(fileItem.id));
        }

        return div;
    }

    updateFileItemUI(fileId) {
        const element = document.querySelector(`[data-id="${fileId}"]`);
        if (!element) return;

        const fileItem = this.files.find(f => f.id === fileId);
        if (!fileItem) return;

        const statusElement = element.querySelector('.status');
        if (statusElement) {
            statusElement.className = `status status-${fileItem.status}`;
            statusElement.textContent = this.getStatusText(fileItem.status);
        }
    }

    getStatusText(status) {
        const statusTexts = {
            pending: '待处理',
            processing: '处理中',
            completed: '已完成',
            error: '失败'
        };
        return statusTexts[status] || status;
    }

    removeFile(fileId) {
        this.files = this.files.filter(f => f.id !== fileId);
        this.updateFilesUI();

        if (this.files.length === 0) {
            this.hideSection('settings-section');
            this.hideSection('files-section');
        }
    }

    // Theme management
    toggleTheme() {
        this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.applyTheme();
        localStorage.setItem('theme', this.currentTheme);
    }

    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.currentTheme);
        
        const themeIcon = document.querySelector('.theme-icon');
        if (themeIcon) {
            themeIcon.textContent = this.currentTheme === 'light' ? '🌙' : '☀️';
        }
    }

    // Modal management
    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('hidden');
        }
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    // Section visibility
    showSection(sectionId) {
        const section = document.getElementById(sectionId);
        if (section) {
            section.classList.remove('hidden');
        }
    }

    hideSection(sectionId) {
        const section = document.getElementById(sectionId);
        if (section) {
            section.classList.add('hidden');
        }
    }

    // Settings management
    loadSettings() {
        const saved = localStorage.getItem('compressor-settings');
        if (saved) {
            try {
                const settings = JSON.parse(saved);
                Object.assign(this.settings, settings);
                this.applySettingsToUI();
            } catch (error) {
                console.warn('Failed to load saved settings:', error);
            }
        }
    }

    saveSettings() {
        try {
            localStorage.setItem('compressor-settings', JSON.stringify(this.settings));
            console.log('Settings saved');
        } catch (error) {
            console.warn('Failed to save settings:', error);
        }
    }

    saveAdvancedSettings() {
        const maxFileSizeInput = document.getElementById('max-file-size-input');
        const workerCountInput = document.getElementById('worker-count');
        const enableDebugInput = document.getElementById('enable-debug');

        if (maxFileSizeInput) {
            this.settings.maxFileSize = parseInt(maxFileSizeInput.value) * 1024 * 1024;
        }

        if (workerCountInput) {
            this.settings.workerCount = parseInt(workerCountInput.value);
        }

        if (enableDebugInput) {
            this.settings.debugMode = enableDebugInput.checked;
        }

        this.saveSettings();
        this.hideModal('settings-modal');
        this.showSuccess('设置已保存');
    }

    applySettingsToUI() {
        // Update quality slider
        const qualitySlider = document.getElementById('quality-slider');
        const qualityValue = document.getElementById('quality-value');
        
        if (qualitySlider) {
            qualitySlider.value = this.settings.quality;
            if (qualityValue) {
                qualityValue.textContent = Math.round(this.settings.quality * 100) + '%';
            }
        }

        // Update format select
        const formatSelect = document.getElementById('format-select');
        if (formatSelect) {
            formatSelect.value = this.settings.outputFormat;
        }

        // Update checkboxes
        const maintainAspectRatio = document.getElementById('maintain-aspect-ratio');
        const stripMetadata = document.getElementById('strip-metadata');
        const progressiveJPEG = document.getElementById('progressive-jpeg');

        if (maintainAspectRatio) {
            maintainAspectRatio.checked = this.settings.maintainAspectRatio;
        }

        if (stripMetadata) {
            stripMetadata.checked = this.settings.stripMetadata;
        }

        if (progressiveJPEG) {
            progressiveJPEG.checked = this.settings.progressiveJPEG;
        }

        // Update advanced settings
        const maxFileSizeInput = document.getElementById('max-file-size-input');
        const workerCountInput = document.getElementById('worker-count');
        const enableDebugInput = document.getElementById('enable-debug');

        if (maxFileSizeInput) {
            maxFileSizeInput.value = this.settings.maxFileSize / 1024 / 1024;
        }

        if (workerCountInput) {
            workerCountInput.value = this.settings.workerCount;
        }

        if (enableDebugInput) {
            enableDebugInput.checked = this.settings.debugMode;
        }
    }

    updateUIForCapabilities() {
        const capabilities = window.BrowserDetect ? window.BrowserDetect.getCapabilities() : {};
        
        // Update max file size display
        const maxFileSizeSpan = document.getElementById('max-file-size');
        if (maxFileSizeSpan) {
            maxFileSizeSpan.textContent = this.formatFileSize(this.settings.maxFileSize);
        }

        // Update format options based on browser support
        const formatSelect = document.getElementById('format-select');
        if (formatSelect) {
            // Remove unsupported formats
            if (!capabilities.webp) {
                const webpOption = formatSelect.querySelector('option[value="image/webp"]');
                if (webpOption) webpOption.remove();
            }
        }

        // Disable paste button if not supported
        const pasteBtn = document.getElementById('paste-btn');
        if (pasteBtn && !capabilities.clipboard) {
            pasteBtn.disabled = true;
            pasteBtn.title = '您的浏览器不支持剪贴板功能';
        }
    }

    updateBrowserSupportInfo(capabilities) {
        const browserSupportInfo = document.getElementById('browser-support-info');
        if (!browserSupportInfo) return;

        const supportedFormats = [];
        if (capabilities.webp) supportedFormats.push('WebP');
        if (capabilities.avif) supportedFormats.push('AVIF');
        supportedFormats.push('JPEG', 'PNG');

        browserSupportInfo.innerHTML = `
            <p><strong>支持的格式:</strong> ${supportedFormats.join(', ')}</p>
            <p><strong>Worker 支持:</strong> ${capabilities.worker ? '是' : '否'}</p>
            <p><strong>最大画布尺寸:</strong> ${capabilities.maxCanvasSize}×${capabilities.maxCanvasSize}</p>
            <p><strong>剪贴板支持:</strong> ${capabilities.clipboard ? '是' : '否'}</p>
        `;
    }

    // Utility functions
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    getExtensionFromMimeType(mimeType) {
        const map = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp',
            'image/avif': 'avif',
            'image/gif': 'gif'
        };
        return map[mimeType] || 'jpg';
    }

    changeFileExtension(filename, newExtension) {
        const lastDot = filename.lastIndexOf('.');
        if (lastDot === -1) {
            return filename + '.' + newExtension;
        }
        return filename.substring(0, lastDot) + '.' + newExtension;
    }

    hideLoadingScreen() {
        const loadingScreen = document.getElementById('loading-screen');
        const app = document.getElementById('app');
        
        if (loadingScreen) {
            loadingScreen.classList.add('hidden');
        }
        
        if (app) {
            app.classList.remove('hidden');
        }
    }

    // Notification methods
    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showWarning(message) {
        this.showNotification(message, 'warning');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type = 'info') {
        // Simple alert for now - could be enhanced with a proper notification system
        if (type === 'error') {
            alert('错误: ' + message);
        } else if (type === 'warning') {
            console.warn(message);
        } else {
            console.log(message);
        }
    }

    // Keyboard shortcuts
    handleKeyboard(event) {
        // Ctrl/Cmd + O: Open files
        if ((event.ctrlKey || event.metaKey) && event.key === 'o') {
            event.preventDefault();
            document.getElementById('file-input')?.click();
        }

        // Ctrl/Cmd + Enter: Start compression
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            if (!this.isProcessing && this.files.length > 0) {
                this.compressAll();
            }
        }

        // Escape: Close modals or cancel
        if (event.key === 'Escape') {
            const visibleModal = document.querySelector('.modal:not(.hidden)');
            if (visibleModal) {
                visibleModal.classList.add('hidden');
            } else if (this.isProcessing) {
                this.cancelCompression();
            }
        }
    }

    // Cleanup
    cleanup() {
        if (window.MemoryMonitor) {
            window.MemoryMonitor.destroy();
        }
        
        if (window.URLManager) {
            window.URLManager.revokeAll();
        }

        this.saveSettings();
    }
}

// Initialize the application
window.addEventListener('load', () => {
    window.imageCompressorApp = new ImageCompressorApp();
});