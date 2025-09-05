class MemoryMonitor {
    constructor() {
        this.maxMemoryUsage = 0;
        this.currentMemoryUsage = 0;
        this.memoryLimit = this.getMemoryLimit();
        this.callbacks = {
            warning: [],
            critical: [],
            normal: []
        };
        this.warningThreshold = 0.7; // 70%
        this.criticalThreshold = 0.9; // 90%
        this.lastWarningTime = 0;
        this.monitoringInterval = null;
        
        this.startMonitoring();
    }

    getMemoryLimit() {
        // Use browser detection to get appropriate memory limit
        if (window.BrowserDetect) {
            return window.BrowserDetect.getMemoryLimit();
        }
        
        // Fallback memory limits
        const userAgent = navigator.userAgent;
        if (/Mobile|Android|iPhone|iPad/.test(userAgent)) {
            return 128 * 1024 * 1024; // 128MB for mobile
        } else if (/Safari/.test(userAgent) && !/Chrome/.test(userAgent)) {
            return 512 * 1024 * 1024; // 512MB for Safari
        } else {
            return 1024 * 1024 * 1024; // 1GB for others
        }
    }

    startMonitoring() {
        // Monitor memory usage every 2 seconds
        this.monitoringInterval = setInterval(() => {
            this.updateMemoryUsage();
        }, 2000);
    }

    stopMonitoring() {
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = null;
        }
    }

    updateMemoryUsage() {
        if ('memory' in performance) {
            // Chrome provides memory information
            const memInfo = performance.memory;
            this.currentMemoryUsage = memInfo.usedJSHeapSize;
            this.maxMemoryUsage = Math.max(this.maxMemoryUsage, this.currentMemoryUsage);
            
            this.checkMemoryStatus();
        } else {
            // Fallback: estimate based on processed data
            this.estimateMemoryUsage();
        }
    }

    estimateMemoryUsage() {
        // Rough estimation based on DOM elements and data
        const canvasElements = document.querySelectorAll('canvas').length;
        const imageElements = document.querySelectorAll('img').length;
        const estimatedUsage = (canvasElements * 4 + imageElements * 2) * 1024 * 1024; // Rough estimate
        
        this.currentMemoryUsage = estimatedUsage;
        this.maxMemoryUsage = Math.max(this.maxMemoryUsage, this.currentMemoryUsage);
        
        this.checkMemoryStatus();
    }

    checkMemoryStatus() {
        const usage = this.currentMemoryUsage / this.memoryLimit;
        
        if (usage >= this.criticalThreshold) {
            this.triggerCallback('critical', {
                usage: usage,
                current: this.currentMemoryUsage,
                limit: this.memoryLimit
            });
        } else if (usage >= this.warningThreshold) {
            // Only trigger warning once every 10 seconds to avoid spam
            const now = Date.now();
            if (now - this.lastWarningTime > 10000) {
                this.lastWarningTime = now;
                this.triggerCallback('warning', {
                    usage: usage,
                    current: this.currentMemoryUsage,
                    limit: this.memoryLimit
                });
            }
        } else {
            this.triggerCallback('normal', {
                usage: usage,
                current: this.currentMemoryUsage,
                limit: this.memoryLimit
            });
        }
    }

    triggerCallback(type, data) {
        this.callbacks[type].forEach(callback => {
            try {
                callback(data);
            } catch (e) {
                console.error('Memory monitor callback error:', e);
            }
        });
    }

    onWarning(callback) {
        this.callbacks.warning.push(callback);
    }

    onCritical(callback) {
        this.callbacks.critical.push(callback);
    }

    onNormal(callback) {
        this.callbacks.normal.push(callback);
    }

    removeCallback(type, callback) {
        const index = this.callbacks[type].indexOf(callback);
        if (index > -1) {
            this.callbacks[type].splice(index, 1);
        }
    }

    getMemoryInfo() {
        return {
            current: this.currentMemoryUsage,
            max: this.maxMemoryUsage,
            limit: this.memoryLimit,
            usage: this.currentMemoryUsage / this.memoryLimit,
            available: this.memoryLimit - this.currentMemoryUsage,
            formatted: {
                current: this.formatBytes(this.currentMemoryUsage),
                max: this.formatBytes(this.maxMemoryUsage),
                limit: this.formatBytes(this.memoryLimit),
                available: this.formatBytes(this.memoryLimit - this.currentMemoryUsage)
            }
        };
    }

    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    canProcess(estimatedSize) {
        const available = this.memoryLimit - this.currentMemoryUsage;
        return available > estimatedSize * 1.5; // 50% buffer
    }

    estimateImageMemory(width, height, quality = 1) {
        // Estimate memory usage for processing an image
        // RGBA data: width * height * 4 bytes
        // Additional overhead for processing
        const baseMemory = width * height * 4;
        const processingOverhead = baseMemory * 0.5; // 50% overhead
        return Math.ceil((baseMemory + processingOverhead) * quality);
    }

    getRecommendedBatchSize(fileSize, imageWidth, imageHeight) {
        const memoryPerImage = this.estimateImageMemory(imageWidth, imageHeight);
        const available = this.memoryLimit - this.currentMemoryUsage;
        const safeMemory = available * 0.7; // Use only 70% of available memory
        
        const maxImages = Math.floor(safeMemory / memoryPerImage);
        return Math.max(1, Math.min(maxImages, 10)); // Between 1-10 images
    }

    shouldReduceQuality() {
        const usage = this.currentMemoryUsage / this.memoryLimit;
        return usage > this.warningThreshold;
    }

    shouldUseWorker() {
        const usage = this.currentMemoryUsage / this.memoryLimit;
        return usage > 0.5 && window.BrowserDetect && window.BrowserDetect.capabilities.worker;
    }

    forceGarbageCollection() {
        // Try to trigger garbage collection
        if (window.gc) {
            window.gc(); // Only available in Chrome with --js-flags="--expose-gc"
        }
        
        // Create and destroy objects to encourage GC
        for (let i = 0; i < 100; i++) {
            const temp = new Array(1000);
            temp.fill(0);
        }
    }

    clearCaches() {
        // Clear any cached data
        const canvases = document.querySelectorAll('canvas');
        canvases.forEach(canvas => {
            if (canvas.dataset.temporary === 'true') {
                canvas.remove();
            }
        });
        
        // Clear blob URLs
        if (window.cachedBlobUrls) {
            window.cachedBlobUrls.forEach(url => {
                URL.revokeObjectURL(url);
            });
            window.cachedBlobUrls = [];
        }
    }

    emergencyCleanup() {
        this.clearCaches();
        this.forceGarbageCollection();
        
        // Reduce quality settings if available
        if (window.compressionSettings) {
            window.compressionSettings.quality = Math.max(0.1, window.compressionSettings.quality * 0.7);
        }
        
        console.warn('Emergency memory cleanup performed');
    }

    log() {
        const info = this.getMemoryInfo();
        console.group('Memory Status');
        console.log('Current:', info.formatted.current);
        console.log('Maximum:', info.formatted.max);
        console.log('Limit:', info.formatted.limit);
        console.log('Available:', info.formatted.available);
        console.log('Usage:', (info.usage * 100).toFixed(1) + '%');
        console.groupEnd();
    }

    destroy() {
        this.stopMonitoring();
        this.callbacks = { warning: [], critical: [], normal: [] };
    }
}

// Create global instance
window.MemoryMonitor = new MemoryMonitor();

// Export for modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MemoryMonitor;
}