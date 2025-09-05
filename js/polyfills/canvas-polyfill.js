// Canvas polyfills for older browsers and Safari

(function() {
    'use strict';

    // HTMLCanvasElement.toBlob polyfill for Safari and older browsers
    if (!HTMLCanvasElement.prototype.toBlob) {
        Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
            value: function(callback, type, quality) {
                var canvas = this;
                setTimeout(function() {
                    try {
                        var dataURL = canvas.toDataURL(type, quality);
                        var blob = dataURLToBlob(dataURL);
                        callback(blob);
                    } catch (e) {
                        callback(null);
                    }
                });
            }
        });
    }

    // Helper function to convert dataURL to Blob
    function dataURLToBlob(dataURL) {
        var arr = dataURL.split(',');
        var mime = arr[0].match(/:(.*?);/)[1];
        var bstr = atob(arr[1]);
        var n = bstr.length;
        var u8arr = new Uint8Array(n);
        
        while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        
        return new Blob([u8arr], { type: mime });
    }

    // Canvas size limit detection and handling
    var CanvasSizeLimit = {
        maxSize: null,
        tested: false,

        getMaxSize: function() {
            if (!this.tested) {
                this.maxSize = this.detectMaxSize();
                this.tested = true;
            }
            return this.maxSize;
        },

        detectMaxSize: function() {
            var canvas = document.createElement('canvas');
            var ctx = canvas.getContext('2d');
            var sizes = [32768, 16384, 8192, 4096, 2048];
            
            for (var i = 0; i < sizes.length; i++) {
                try {
                    canvas.width = sizes[i];
                    canvas.height = sizes[i];
                    ctx.fillStyle = 'red';
                    ctx.fillRect(0, 0, 1, 1);
                    var imageData = ctx.getImageData(0, 0, 1, 1);
                    if (imageData.data[0] === 255) {
                        return sizes[i];
                    }
                } catch (e) {
                    continue;
                }
            }
            return 2048; // Conservative fallback
        },

        createSafeCanvas: function(width, height) {
            var maxSize = this.getMaxSize();
            var canvas = document.createElement('canvas');
            
            canvas.width = Math.min(width, maxSize);
            canvas.height = Math.min(height, maxSize);
            
            return canvas;
        }
    };

    // Extend Canvas with safe creation method
    if (typeof window !== 'undefined') {
        window.CanvasSizeLimit = CanvasSizeLimit;
    }

    // Enhanced drawImage with error handling
    var originalDrawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function() {
        try {
            return originalDrawImage.apply(this, arguments);
        } catch (e) {
            console.warn('Canvas drawImage failed, attempting fallback:', e);
            // Attempt to draw a smaller version
            if (arguments.length >= 3 && arguments[1] && arguments[2]) {
                var img = arguments[0];
                var dx = arguments[1];
                var dy = arguments[2];
                var dw = arguments[3] || img.width || img.naturalWidth;
                var dh = arguments[4] || img.height || img.naturalHeight;
                
                // Try with smaller dimensions
                return originalDrawImage.call(this, img, dx, dy, Math.min(dw, 2048), Math.min(dh, 2048));
            }
            throw e;
        }
    };

    // ImageData processing helpers for older browsers
    if (!window.ImageData) {
        window.ImageData = function(data, width, height) {
            var imageData = {
                data: data,
                width: width,
                height: height || data.length / (width * 4)
            };
            return imageData;
        };
    }

    // Canvas memory management utilities
    var CanvasMemoryManager = {
        canvases: new WeakSet(),
        
        createManagedCanvas: function(width, height) {
            var canvas = CanvasSizeLimit.createSafeCanvas(width, height);
            this.canvases.add(canvas);
            return canvas;
        },
        
        releaseCanvas: function(canvas) {
            if (canvas && canvas.getContext) {
                var ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                }
                canvas.width = 1;
                canvas.height = 1;
            }
        },
        
        emergencyCleanup: function() {
            // Try to clean up any cached canvases
            var canvases = document.querySelectorAll('canvas');
            for (var i = 0; i < canvases.length; i++) {
                var canvas = canvases[i];
                if (canvas.dataset && canvas.dataset.temporary === 'true') {
                    this.releaseCanvas(canvas);
                }
            }
        }
    };

    // Expose memory manager globally
    if (typeof window !== 'undefined') {
        window.CanvasMemoryManager = CanvasMemoryManager;
    }

    // Safari-specific fixes
    var isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
    
    if (isSafari) {
        // Safari has issues with very large canvas operations
        var originalGetContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(contextType, contextAttributes) {
            var ctx = originalGetContext.call(this, contextType, contextAttributes);
            
            if (ctx && contextType === '2d') {
                // Override problematic operations with safer versions
                var originalCreateImageData = ctx.createImageData;
                ctx.createImageData = function(sw, sh) {
                    try {
                        return originalCreateImageData.call(this, sw, sh);
                    } catch (e) {
                        // Fallback for Safari memory issues
                        console.warn('createImageData failed, using fallback');
                        var data = new Uint8ClampedArray(sw * sh * 4);
                        return new ImageData(data, sw, sh);
                    }
                };
            }
            
            return ctx;
        };
    }

    // Progressive JPEG support detection
    var ProgressiveJPEGSupport = {
        supported: null,
        
        isSupported: function() {
            if (this.supported === null) {
                this.supported = this.detect();
            }
            return this.supported;
        },
        
        detect: function() {
            try {
                var canvas = document.createElement('canvas');
                canvas.width = 1;
                canvas.height = 1;
                var dataURL = canvas.toDataURL('image/jpeg', 0.5);
                return dataURL.indexOf('data:image/jpeg') === 0;
            } catch (e) {
                return false;
            }
        }
    };

    // Expose progressive JPEG support detection
    if (typeof window !== 'undefined') {
        window.ProgressiveJPEGSupport = ProgressiveJPEGSupport;
    }

    // Canvas context loss handling
    function handleContextLoss() {
        document.addEventListener('webglcontextlost', function(e) {
            console.warn('WebGL context lost, falling back to 2D canvas');
            e.preventDefault();
        });
        
        document.addEventListener('webglcontextrestored', function(e) {
            console.log('WebGL context restored');
        });
    }

    // Initialize context loss handling
    if (typeof document !== 'undefined') {
        handleContextLoss();
    }

    // Utility function for feature detection
    var FeatureDetection = {
        hasFileAPI: function() {
            return window.File && window.FileReader && window.FileList && window.Blob;
        },
        
        hasCanvasAPI: function() {
            try {
                var canvas = document.createElement('canvas');
                return !!(canvas.getContext && canvas.getContext('2d'));
            } catch (e) {
                return false;
            }
        },
        
        hasWorkerAPI: function() {
            return typeof Worker !== 'undefined';
        },
        
        hasOffscreenCanvas: function() {
            return typeof OffscreenCanvas !== 'undefined';
        },
        
        log: function() {
            console.group('Canvas Feature Detection');
            console.log('File API:', this.hasFileAPI());
            console.log('Canvas API:', this.hasCanvasAPI());
            console.log('Worker API:', this.hasWorkerAPI());
            console.log('OffscreenCanvas:', this.hasOffscreenCanvas());
            console.log('Max Canvas Size:', CanvasSizeLimit.getMaxSize());
            console.log('Progressive JPEG:', ProgressiveJPEGSupport.isSupported());
            console.groupEnd();
        }
    };

    // Expose feature detection globally
    if (typeof window !== 'undefined') {
        window.CanvasFeatureDetection = FeatureDetection;
        
        // Auto-log features in development
        if (window.location && window.location.hostname === 'localhost') {
            FeatureDetection.log();
        }
    }

})();