class BrowserDetect {
    constructor() {
        this.capabilities = null;
        this.init();
    }

    init() {
        this.capabilities = {
            webp: this.checkWebPSupport(),
            avif: this.checkAVIFSupport(),
            heic: this.checkHEICSupport(),
            maxCanvasSize: this.getMaxCanvasSize(),
            worker: this.checkWorkerSupport(),
            indexedDB: this.checkIndexedDBSupport(),
            clipboard: this.checkClipboardSupport(),
            offscreenCanvas: this.checkOffscreenCanvasSupport(),
            fileSystem: this.checkFileSystemSupport(),
            safari: this.isSafari(),
            chrome: this.isChrome(),
            firefox: this.isFirefox(),
            edge: this.isEdge(),
            mobile: this.isMobile()
        };
    }

    checkWebPSupport() {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 1;
            canvas.height = 1;
            const dataURL = canvas.toDataURL('image/webp');
            return dataURL.indexOf('data:image/webp') === 0;
        } catch (e) {
            return false;
        }
    }

    checkAVIFSupport() {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 1;
            canvas.height = 1;
            const dataURL = canvas.toDataURL('image/avif');
            return dataURL.indexOf('data:image/avif') === 0;
        } catch (e) {
            return false;
        }
    }

    checkHEICSupport() {
        // HEIC is mainly supported through native conversion
        return this.isSafari() && this.isMobile();
    }

    getMaxCanvasSize() {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Test different sizes to find the maximum
        const sizes = [32768, 16384, 8192, 4096, 2048];
        
        for (const size of sizes) {
            try {
                canvas.width = size;
                canvas.height = size;
                ctx.fillStyle = 'red';
                ctx.fillRect(0, 0, 1, 1);
                const imageData = ctx.getImageData(0, 0, 1, 1);
                if (imageData.data[0] === 255) {
                    return size;
                }
            } catch (e) {
                continue;
            }
        }
        return 2048; // Fallback
    }

    checkWorkerSupport() {
        return typeof Worker !== 'undefined';
    }

    checkIndexedDBSupport() {
        return 'indexedDB' in window;
    }

    checkClipboardSupport() {
        return navigator.clipboard && typeof navigator.clipboard.read === 'function';
    }

    checkOffscreenCanvasSupport() {
        return typeof OffscreenCanvas !== 'undefined';
    }

    checkFileSystemSupport() {
        return 'showDirectoryPicker' in window;
    }

    isSafari() {
        const ua = navigator.userAgent;
        return /^((?!chrome|android).)*safari/i.test(ua);
    }

    isChrome() {
        return /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);
    }

    isFirefox() {
        return /Firefox/.test(navigator.userAgent);
    }

    isEdge() {
        return /Edg/.test(navigator.userAgent);
    }

    isMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    getCapabilities() {
        return { ...this.capabilities };
    }

    getSupportedFormats() {
        const formats = ['image/jpeg', 'image/png'];
        
        if (this.capabilities.webp) {
            formats.push('image/webp');
        }
        
        if (this.capabilities.avif) {
            formats.push('image/avif');
        }
        
        return formats;
    }

    getOptimalFormat() {
        if (this.capabilities.avif) return 'image/avif';
        if (this.capabilities.webp) return 'image/webp';
        return 'image/jpeg';
    }

    getMemoryLimit() {
        // Rough memory limits based on browser
        if (this.capabilities.safari && this.capabilities.mobile) {
            return 256 * 1024 * 1024; // 256MB for Safari mobile
        } else if (this.capabilities.safari) {
            return 512 * 1024 * 1024; // 512MB for Safari desktop
        } else if (this.capabilities.chrome) {
            return 1024 * 1024 * 1024; // 1GB for Chrome
        } else {
            return 512 * 1024 * 1024; // 512MB default
        }
    }

    getWorkerLimit() {
        const cores = navigator.hardwareConcurrency || 2;
        if (this.capabilities.mobile) {
            return Math.min(cores, 2); // Limit to 2 workers on mobile
        }
        return Math.min(cores, 4); // Max 4 workers
    }

    canProcessLargeFiles() {
        return !this.capabilities.mobile && this.capabilities.worker;
    }

    shouldUseWorker(fileSize) {
        // Use worker for files larger than 5MB or if processing multiple files
        return this.capabilities.worker && fileSize > 5 * 1024 * 1024;
    }

    log() {
        console.group('Browser Capabilities');
        console.table(this.capabilities);
        console.log('Supported formats:', this.getSupportedFormats());
        console.log('Optimal format:', this.getOptimalFormat());
        console.log('Memory limit:', (this.getMemoryLimit() / 1024 / 1024).toFixed(0) + 'MB');
        console.log('Worker limit:', this.getWorkerLimit());
        console.groupEnd();
    }
}

// Create global instance
window.BrowserDetect = new BrowserDetect();

// Export for modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BrowserDetect;
}