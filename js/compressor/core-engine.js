class CoreEngine {
    constructor() {
        this.defaultOptions = {
            quality: 0.8,
            maxWidth: null,
            maxHeight: null,
            outputFormat: 'auto', // 'auto', 'image/jpeg', 'image/png', 'image/webp'
            maintainAspectRatio: true,
            progressive: true, // For JPEG
            stripMetadata: false,
            backgroundColor: '#FFFFFF' // For formats that don't support transparency
        };
        
        this.processingQueue = [];
        this.isProcessing = false;
    }

    async compressImage(file, options = {}) {
        const opts = { ...this.defaultOptions, ...options };
        
        try {
            // Validate file first
            if (window.FileValidator) {
                const validation = await window.FileValidator.validateFile(file);
                if (!validation.isValid) {
                    throw new Error('File validation failed: ' + validation.errors.join(', '));
                }
            }

            // Check memory availability
            if (window.MemoryMonitor && !window.MemoryMonitor.canProcess(file.size * 4)) {
                throw new Error('Insufficient memory to process this image');
            }

            // Determine optimal processing method
            const processingMethod = this.selectProcessingMethod(file, opts);
            
            let result;
            switch (processingMethod) {
                case 'worker':
                    result = await this.compressWithWorker(file, opts);
                    break;
                case 'chunks':
                    result = await this.compressInChunks(file, opts);
                    break;
                default:
                    result = await this.compressDirect(file, opts);
            }

            return result;

        } catch (error) {
            console.error('Compression failed:', error);
            throw error;
        }
    }

    async compressDirect(file, options) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            img.onload = async () => {
                try {
                    URL.revokeObjectURL(img.src);
                    
                    // Calculate dimensions
                    const dimensions = this.calculateDimensions(img.naturalWidth, img.naturalHeight, options);
                    
                    // Set canvas size
                    canvas.width = dimensions.width;
                    canvas.height = dimensions.height;

                    // Enable image smoothing for better quality
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';

                    // Set background for formats that don't support transparency
                    const outputFormat = this.determineOutputFormat(file, options);
                    if (outputFormat === 'image/jpeg') {
                        ctx.fillStyle = options.backgroundColor;
                        ctx.fillRect(0, 0, dimensions.width, dimensions.height);
                    }

                    // Draw image
                    ctx.drawImage(img, 0, 0, dimensions.width, dimensions.height);

                    // Convert to blob
                    if (canvas.toBlob) {
                        canvas.toBlob((blob) => {
                            if (blob) {
                                const result = {
                                    blob: blob,
                                    originalSize: file.size,
                                    compressedSize: blob.size,
                                    compressionRatio: (1 - blob.size / file.size) * 100,
                                    outputFormat: outputFormat,
                                    dimensions: dimensions,
                                    originalDimensions: {
                                        width: img.naturalWidth,
                                        height: img.naturalHeight
                                    }
                                };
                                resolve(result);
                            } else {
                                reject(new Error('Failed to create compressed blob'));
                            }
                        }, outputFormat, options.quality);
                    } else {
                        // Fallback for browsers without toBlob support
                        const dataURL = canvas.toDataURL(outputFormat, options.quality);
                        const blob = this.dataURLToBlob(dataURL);
                        
                        const result = {
                            blob: blob,
                            originalSize: file.size,
                            compressedSize: blob.size,
                            compressionRatio: (1 - blob.size / file.size) * 100,
                            outputFormat: outputFormat,
                            dimensions: dimensions,
                            originalDimensions: {
                                width: img.naturalWidth,
                                height: img.naturalHeight
                            }
                        };
                        resolve(result);
                    }

                } catch (error) {
                    reject(error);
                }
            };

            img.onerror = () => {
                URL.revokeObjectURL(img.src);
                reject(new Error('Failed to load image'));
            };

            img.src = URL.createObjectURL(file);
        });
    }

    async compressWithWorker(file, options) {
        if (!window.Worker) {
            return this.compressDirect(file, options);
        }

        return new Promise((resolve, reject) => {
            const worker = new Worker('js/workers/compress-worker.js');
            
            worker.onmessage = (e) => {
                const { success, result, error } = e.data;
                worker.terminate();
                
                if (success) {
                    resolve(result);
                } else {
                    reject(new Error(error));
                }
            };

            worker.onerror = (error) => {
                worker.terminate();
                reject(error);
            };

            // Send file and options to worker
            worker.postMessage({
                file: file,
                options: options
            });

            // Timeout after 30 seconds
            setTimeout(() => {
                worker.terminate();
                reject(new Error('Compression timeout'));
            }, 30000);
        });
    }

    async compressInChunks(file, options) {
        // For very large images, process in chunks to avoid memory issues
        const img = new Image();
        
        return new Promise((resolve, reject) => {
            img.onload = async () => {
                try {
                    URL.revokeObjectURL(img.src);
                    
                    const maxChunkSize = window.BrowserDetect ? 
                        window.BrowserDetect.capabilities.maxCanvasSize / 2 : 4096;
                    
                    if (img.naturalWidth <= maxChunkSize && img.naturalHeight <= maxChunkSize) {
                        // Image is small enough to process directly
                        return resolve(await this.compressDirect(file, options));
                    }

                    // Calculate target dimensions
                    const dimensions = this.calculateDimensions(img.naturalWidth, img.naturalHeight, options);
                    
                    // Create final canvas
                    const finalCanvas = document.createElement('canvas');
                    finalCanvas.width = dimensions.width;
                    finalCanvas.height = dimensions.height;
                    const finalCtx = finalCanvas.getContext('2d');

                    // Set background
                    const outputFormat = this.determineOutputFormat(file, options);
                    if (outputFormat === 'image/jpeg') {
                        finalCtx.fillStyle = options.backgroundColor;
                        finalCtx.fillRect(0, 0, dimensions.width, dimensions.height);
                    }

                    // Calculate chunk dimensions
                    const xChunks = Math.ceil(img.naturalWidth / maxChunkSize);
                    const yChunks = Math.ceil(img.naturalHeight / maxChunkSize);

                    // Process each chunk
                    for (let y = 0; y < yChunks; y++) {
                        for (let x = 0; x < xChunks; x++) {
                            const chunkCanvas = document.createElement('canvas');
                            const chunkCtx = chunkCanvas.getContext('2d');

                            const sourceX = x * maxChunkSize;
                            const sourceY = y * maxChunkSize;
                            const sourceWidth = Math.min(maxChunkSize, img.naturalWidth - sourceX);
                            const sourceHeight = Math.min(maxChunkSize, img.naturalHeight - sourceY);

                            const targetX = (sourceX / img.naturalWidth) * dimensions.width;
                            const targetY = (sourceY / img.naturalHeight) * dimensions.height;
                            const targetWidth = (sourceWidth / img.naturalWidth) * dimensions.width;
                            const targetHeight = (sourceHeight / img.naturalHeight) * dimensions.height;

                            chunkCanvas.width = targetWidth;
                            chunkCanvas.height = targetHeight;

                            chunkCtx.imageSmoothingEnabled = true;
                            chunkCtx.imageSmoothingQuality = 'high';

                            chunkCtx.drawImage(
                                img,
                                sourceX, sourceY, sourceWidth, sourceHeight,
                                0, 0, targetWidth, targetHeight
                            );

                            finalCtx.drawImage(chunkCanvas, targetX, targetY);
                        }
                    }

                    // Convert to blob
                    finalCanvas.toBlob((blob) => {
                        if (blob) {
                            const result = {
                                blob: blob,
                                originalSize: file.size,
                                compressedSize: blob.size,
                                compressionRatio: (1 - blob.size / file.size) * 100,
                                outputFormat: outputFormat,
                                dimensions: dimensions,
                                originalDimensions: {
                                    width: img.naturalWidth,
                                    height: img.naturalHeight
                                },
                                processedInChunks: true
                            };
                            resolve(result);
                        } else {
                            reject(new Error('Failed to create compressed blob from chunks'));
                        }
                    }, outputFormat, options.quality);

                } catch (error) {
                    reject(error);
                }
            };

            img.onerror = () => {
                URL.revokeObjectURL(img.src);
                reject(new Error('Failed to load image for chunk processing'));
            };

            img.src = URL.createObjectURL(file);
        });
    }

    selectProcessingMethod(file, options) {
        const fileSize = file.size;
        const memoryLimit = window.MemoryMonitor ? window.MemoryMonitor.getMemoryLimit() : 512 * 1024 * 1024;
        
        // Use worker for large files if available
        if (window.BrowserDetect && window.BrowserDetect.capabilities.worker && fileSize > 10 * 1024 * 1024) {
            return 'worker';
        }
        
        // Use chunk processing for very large files or limited memory
        if (fileSize > memoryLimit * 0.1 || (window.MemoryMonitor && window.MemoryMonitor.shouldReduceQuality())) {
            return 'chunks';
        }
        
        return 'direct';
    }

    calculateDimensions(originalWidth, originalHeight, options) {
        let { maxWidth, maxHeight, maintainAspectRatio } = options;

        // If no size constraints, return original dimensions
        if (!maxWidth && !maxHeight) {
            return { width: originalWidth, height: originalHeight };
        }

        let width = originalWidth;
        let height = originalHeight;

        if (maintainAspectRatio) {
            const aspectRatio = originalWidth / originalHeight;

            if (maxWidth && maxHeight) {
                // Fit within both constraints
                if (originalWidth / maxWidth > originalHeight / maxHeight) {
                    width = maxWidth;
                    height = Math.round(maxWidth / aspectRatio);
                } else {
                    height = maxHeight;
                    width = Math.round(maxHeight * aspectRatio);
                }
            } else if (maxWidth) {
                width = Math.min(maxWidth, originalWidth);
                height = Math.round(width / aspectRatio);
            } else if (maxHeight) {
                height = Math.min(maxHeight, originalHeight);
                width = Math.round(height * aspectRatio);
            }
        } else {
            if (maxWidth) width = Math.min(maxWidth, originalWidth);
            if (maxHeight) height = Math.min(maxHeight, originalHeight);
        }

        return { width: Math.round(width), height: Math.round(height) };
    }

    determineOutputFormat(file, options) {
        if (options.outputFormat !== 'auto') {
            return options.outputFormat;
        }

        // Auto-select best format based on browser capabilities
        const browserCapabilities = window.BrowserDetect ? window.BrowserDetect.getCapabilities() : {};
        
        // For photos, prefer AVIF > WebP > JPEG
        if (browserCapabilities.avif && file.type !== 'image/png') {
            return 'image/avif';
        }
        
        if (browserCapabilities.webp && file.type !== 'image/png') {
            return 'image/webp';
        }

        // For PNG images, try to maintain PNG if it has transparency
        if (file.type === 'image/png') {
            return 'image/png';
        }

        return 'image/jpeg';
    }

    dataURLToBlob(dataURL) {
        const [header, data] = dataURL.split(',');
        const mime = header.match(/:(.*?);/)[1];
        const binary = atob(data);
        const array = new Uint8Array(binary.length);
        
        for (let i = 0; i < binary.length; i++) {
            array[i] = binary.charCodeAt(i);
        }
        
        return new Blob([array], { type: mime });
    }

    async compressMultiple(files, options = {}) {
        const results = [];
        const errors = [];

        // Process files in batches to manage memory
        const batchSize = window.MemoryMonitor ? 
            window.MemoryMonitor.getRecommendedBatchSize(0, 1920, 1080) : 3;

        for (let i = 0; i < files.length; i += batchSize) {
            const batch = files.slice(i, i + batchSize);
            const batchPromises = batch.map(async (file, index) => {
                try {
                    const result = await this.compressImage(file, options);
                    return { success: true, index: i + index, result };
                } catch (error) {
                    return { success: false, index: i + index, error: error.message };
                }
            });

            const batchResults = await Promise.all(batchPromises);
            
            batchResults.forEach(({ success, index, result, error }) => {
                if (success) {
                    results.push({ index, result });
                } else {
                    errors.push({ index, error });
                }
            });

            // Small delay between batches to allow memory cleanup
            if (i + batchSize < files.length) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }

        return { results, errors };
    }

    // Utility method to get optimal quality based on file characteristics
    getOptimalQuality(file, targetSizeReduction = 0.7) {
        // Start with default quality
        let quality = this.defaultOptions.quality;

        // Adjust based on file size
        const fileSizeMB = file.size / (1024 * 1024);
        if (fileSizeMB > 10) {
            quality = Math.max(0.6, quality - 0.1);
        } else if (fileSizeMB > 5) {
            quality = Math.max(0.7, quality - 0.05);
        }

        // Adjust based on memory pressure
        if (window.MemoryMonitor && window.MemoryMonitor.shouldReduceQuality()) {
            quality = Math.max(0.5, quality - 0.2);
        }

        return quality;
    }

    // Utility method to estimate compression result
    estimateCompression(file, options = {}) {
        const opts = { ...this.defaultOptions, ...options };
        const fileSizeMB = file.size / (1024 * 1024);
        
        // Rough estimation based on quality and format
        let estimatedReduction = 0;
        
        if (opts.outputFormat === 'image/avif') {
            estimatedReduction = 0.7 + (1 - opts.quality) * 0.2;
        } else if (opts.outputFormat === 'image/webp') {
            estimatedReduction = 0.6 + (1 - opts.quality) * 0.3;
        } else if (opts.outputFormat === 'image/jpeg') {
            estimatedReduction = 0.4 + (1 - opts.quality) * 0.4;
        } else {
            estimatedReduction = 0.2 + (1 - opts.quality) * 0.3;
        }

        // Adjust for size reduction
        if (opts.maxWidth || opts.maxHeight) {
            estimatedReduction += 0.2;
        }

        const estimatedSize = Math.round(file.size * (1 - estimatedReduction));
        
        return {
            estimatedSize,
            estimatedReduction: estimatedReduction * 100,
            estimatedSavings: file.size - estimatedSize
        };
    }
}

// Create global instance
window.CoreEngine = new CoreEngine();

// Export for modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CoreEngine;
}