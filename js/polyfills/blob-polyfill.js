// Blob and URL polyfills for older browsers

(function() {
    'use strict';

    // Blob constructor polyfill
    try {
        new Blob();
    } catch (e) {
        window.Blob = function(parts, properties) {
            parts = parts || [];
            properties = properties || {};
            
            var bb = new (window.BlobBuilder || window.WebKitBlobBuilder || window.MozBlobBuilder)();
            
            for (var i = 0; i < parts.length; i++) {
                bb.append(parts[i]);
            }
            
            var blob = bb.getBlob(properties.type);
            return blob;
        };
    }

    // URL.createObjectURL and URL.revokeObjectURL polyfills
    if (!window.URL) {
        window.URL = {};
    }

    if (!window.URL.createObjectURL) {
        var urlMap = {};
        var urlCounter = 0;

        window.URL.createObjectURL = function(blob) {
            var url = 'blob:' + window.location.origin + '/' + (++urlCounter);
            urlMap[url] = blob;
            return url;
        };

        window.URL.revokeObjectURL = function(url) {
            delete urlMap[url];
        };

        // Helper to get blob from URL (for polyfill use)
        window.URL._getBlobFromURL = function(url) {
            return urlMap[url];
        };
    }

    // FileReader enhancements for better error handling
    if (window.FileReader) {
        var originalFileReader = window.FileReader;
        
        window.FileReader = function() {
            var reader = new originalFileReader();
            var originalReadAsDataURL = reader.readAsDataURL;
            var originalReadAsArrayBuffer = reader.readAsArrayBuffer;
            var originalReadAsText = reader.readAsText;

            // Enhanced readAsDataURL with timeout
            reader.readAsDataURL = function(file) {
                var self = this;
                var timeout = setTimeout(function() {
                    self.abort();
                    if (self.onerror) {
                        self.onerror(new Error('FileReader timeout'));
                    }
                }, 30000); // 30 second timeout

                var originalOnLoad = self.onload;
                var originalOnError = self.onerror;

                self.onload = function(e) {
                    clearTimeout(timeout);
                    if (originalOnLoad) originalOnLoad.call(self, e);
                };

                self.onerror = function(e) {
                    clearTimeout(timeout);
                    if (originalOnError) originalOnError.call(self, e);
                };

                return originalReadAsDataURL.call(this, file);
            };

            // Enhanced readAsArrayBuffer with timeout
            reader.readAsArrayBuffer = function(file) {
                var self = this;
                var timeout = setTimeout(function() {
                    self.abort();
                    if (self.onerror) {
                        self.onerror(new Error('FileReader timeout'));
                    }
                }, 30000);

                var originalOnLoad = self.onload;
                var originalOnError = self.onerror;

                self.onload = function(e) {
                    clearTimeout(timeout);
                    if (originalOnLoad) originalOnLoad.call(self, e);
                };

                self.onerror = function(e) {
                    clearTimeout(timeout);
                    if (originalOnError) originalOnError.call(self, e);
                };

                return originalReadAsArrayBuffer.call(this, file);
            };

            return reader;
        };

        // Copy static properties
        for (var prop in originalFileReader) {
            if (originalFileReader.hasOwnProperty(prop)) {
                window.FileReader[prop] = originalFileReader[prop];
            }
        }
    }

    // Enhanced Blob utilities
    var BlobUtils = {
        // Create blob from data URL
        dataURLToBlob: function(dataURL) {
            var arr = dataURL.split(',');
            var mime = arr[0].match(/:(.*?);/)[1];
            var bstr = atob(arr[1]);
            var n = bstr.length;
            var u8arr = new Uint8Array(n);
            
            while (n--) {
                u8arr[n] = bstr.charCodeAt(n);
            }
            
            return new Blob([u8arr], { type: mime });
        },

        // Create blob from array buffer
        arrayBufferToBlob: function(buffer, mimeType) {
            return new Blob([buffer], { type: mimeType || 'application/octet-stream' });
        },

        // Get blob size safely
        getBlobSize: function(blob) {
            return blob.size || blob.fileSize || 0;
        },

        // Check if blob is valid
        isValidBlob: function(blob) {
            return blob && typeof blob === 'object' && 
                   (blob.constructor === Blob || blob.constructor.name === 'Blob') &&
                   typeof blob.size === 'number';
        },

        // Convert blob to array buffer
        blobToArrayBuffer: function(blob) {
            return new Promise(function(resolve, reject) {
                var reader = new FileReader();
                reader.onload = function() {
                    resolve(reader.result);
                };
                reader.onerror = function() {
                    reject(new Error('Failed to read blob as array buffer'));
                };
                reader.readAsArrayBuffer(blob);
            });
        },

        // Convert blob to data URL
        blobToDataURL: function(blob) {
            return new Promise(function(resolve, reject) {
                var reader = new FileReader();
                reader.onload = function() {
                    resolve(reader.result);
                };
                reader.onerror = function() {
                    reject(new Error('Failed to read blob as data URL'));
                };
                reader.readAsDataURL(blob);
            });
        },

        // Download blob as file
        downloadBlob: function(blob, filename) {
            if (navigator.msSaveBlob) {
                // IE 10+
                navigator.msSaveBlob(blob, filename);
                return;
            }

            var link = document.createElement('a');
            var url = URL.createObjectURL(blob);
            
            link.href = url;
            link.download = filename;
            
            // Firefox requires the link to be in the body
            document.body.appendChild(link);
            link.click();
            
            // Clean up
            setTimeout(function() {
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
            }, 100);
        }
    };

    // URL management for memory leak prevention
    var URLManager = {
        urls: new Set(),

        createObjectURL: function(blob) {
            var url = URL.createObjectURL(blob);
            this.urls.add(url);
            return url;
        },

        revokeObjectURL: function(url) {
            if (this.urls.has(url)) {
                URL.revokeObjectURL(url);
                this.urls.delete(url);
            }
        },

        revokeAll: function() {
            this.urls.forEach(function(url) {
                URL.revokeObjectURL(url);
            });
            this.urls.clear();
        },

        getActiveCount: function() {
            return this.urls.size;
        }
    };

    // Auto cleanup on page unload
    if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', function() {
            URLManager.revokeAll();
        });
    }

    // File API enhancements
    var FileUtils = {
        // Check if File API is supported
        isSupported: function() {
            return window.File && window.FileReader && window.FileList && window.Blob;
        },

        // Get file extension
        getFileExtension: function(filename) {
            return filename.slice((filename.lastIndexOf('.') - 1 >>> 0) + 2).toLowerCase();
        },

        // Get file MIME type from extension
        getMimeTypeFromExtension: function(extension) {
            var mimeTypes = {
                'jpg': 'image/jpeg',
                'jpeg': 'image/jpeg',
                'png': 'image/png',
                'gif': 'image/gif',
                'webp': 'image/webp',
                'bmp': 'image/bmp',
                'tiff': 'image/tiff',
                'svg': 'image/svg+xml'
            };
            return mimeTypes[extension.toLowerCase()] || 'application/octet-stream';
        },

        // Validate file type
        isImageFile: function(file) {
            return file.type && file.type.startsWith('image/');
        },

        // Format file size
        formatFileSize: function(bytes) {
            if (bytes === 0) return '0 Bytes';
            var k = 1024;
            var sizes = ['Bytes', 'KB', 'MB', 'GB'];
            var i = Math.floor(Math.log(bytes) / Math.log(k));
            return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
        }
    };

    // Memory monitoring for blob operations
    var BlobMemoryMonitor = {
        activeBlobs: 0,
        totalSize: 0,

        trackBlob: function(blob) {
            this.activeBlobs++;
            this.totalSize += BlobUtils.getBlobSize(blob);
        },

        releaseBlob: function(blob) {
            this.activeBlobs = Math.max(0, this.activeBlobs - 1);
            this.totalSize = Math.max(0, this.totalSize - BlobUtils.getBlobSize(blob));
        },

        getStats: function() {
            return {
                activeBlobs: this.activeBlobs,
                totalSize: this.totalSize,
                formattedSize: FileUtils.formatFileSize(this.totalSize)
            };
        },

        reset: function() {
            this.activeBlobs = 0;
            this.totalSize = 0;
        }
    };

    // Expose utilities globally
    if (typeof window !== 'undefined') {
        window.BlobUtils = BlobUtils;
        window.URLManager = URLManager;
        window.FileUtils = FileUtils;
        window.BlobMemoryMonitor = BlobMemoryMonitor;
        
        // Global cleanup function
        window.cleanupBlobMemory = function() {
            URLManager.revokeAll();
            BlobMemoryMonitor.reset();
        };
    }

    // Feature detection logging
    if (typeof console !== 'undefined' && window.location && window.location.hostname === 'localhost') {
        console.group('Blob/File API Feature Detection');
        console.log('Blob support:', !!window.Blob);
        console.log('File API support:', FileUtils.isSupported());
        console.log('URL.createObjectURL support:', !!window.URL.createObjectURL);
        console.log('FileReader support:', !!window.FileReader);
        console.groupEnd();
    }

})();