class FileValidator {
    constructor() {
        this.maxFileSize = 100 * 1024 * 1024; // 100MB default
        this.supportedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/gif',
            'image/bmp',
            'image/tiff',
            'image/svg+xml'
        ];
        
        // Magic numbers for file type detection
        this.magicNumbers = {
            'image/jpeg': [0xFF, 0xD8, 0xFF],
            'image/png': [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A],
            'image/gif': [0x47, 0x49, 0x46, 0x38],
            'image/webp': [0x52, 0x49, 0x46, 0x46], // RIFF header (WebP uses RIFF container)
            'image/bmp': [0x42, 0x4D],
            'image/tiff': [0x49, 0x49, 0x2A, 0x00], // Little-endian TIFF
            'image/tiff-be': [0x4D, 0x4D, 0x00, 0x2A], // Big-endian TIFF
        };
        
        // HEIC detection (more complex due to various container formats)
        this.heicSignatures = [
            [0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63], // ftyp heic
            [0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x76, 0x63], // ftyp hevc
            [0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x78], // ftyp heix
            [0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x76, 0x78], // ftyp hevx
        ];
    }

    async validateFile(file) {
        const results = {
            isValid: true,
            errors: [],
            warnings: [],
            fileInfo: {
                name: file.name,
                size: file.size,
                type: file.type,
                lastModified: file.lastModified
            },
            detectedType: null,
            isHEIC: false,
            needsConversion: false
        };

        try {
            // Size validation
            if (!this.validateSize(file.size)) {
                results.errors.push(`File size (${this.formatBytes(file.size)}) exceeds maximum allowed (${this.formatBytes(this.maxFileSize)})`);
                results.isValid = false;
            }

            // Memory validation
            if (window.MemoryMonitor) {
                const estimatedMemory = this.estimateProcessingMemory(file.size);
                if (!window.MemoryMonitor.canProcess(estimatedMemory)) {
                    results.warnings.push('File may be too large for current memory conditions');
                }
            }

            // Detect actual file type by magic number
            const detectedType = await this.detectFileType(file);
            results.detectedType = detectedType;

            // Check for HEIC
            results.isHEIC = await this.isHEICFile(file);
            if (results.isHEIC) {
                results.detectedType = 'image/heic';
                results.needsConversion = true;
                
                // Check if HEIC conversion is supported
                if (!this.canConvertHEIC()) {
                    results.warnings.push('HEIC format detected. Conversion may not be fully supported in this browser.');
                }
            }

            // Type validation
            const finalType = results.detectedType || file.type;
            if (!this.validateType(finalType) && !results.isHEIC) {
                results.errors.push(`File type "${finalType}" is not supported`);
                results.isValid = false;
            }

            // Validate file integrity
            const integrityCheck = await this.validateIntegrity(file, results.detectedType);
            if (!integrityCheck.isValid) {
                results.errors.push('File appears to be corrupted or invalid');
                results.isValid = false;
            }

            // Additional image-specific validations
            if (results.isValid && this.isImageType(finalType)) {
                const imageValidation = await this.validateImageFile(file);
                results.errors.push(...imageValidation.errors);
                results.warnings.push(...imageValidation.warnings);
                results.isValid = results.isValid && imageValidation.isValid;
            }

        } catch (error) {
            results.errors.push(`Validation failed: ${error.message}`);
            results.isValid = false;
        }

        return results;
    }

    async validateMultipleFiles(files) {
        const results = [];
        let totalSize = 0;

        for (const file of files) {
            const result = await this.validateFile(file);
            results.push(result);
            if (result.isValid) {
                totalSize += file.size;
            }
        }

        // Check total size limit
        const maxTotalSize = this.maxFileSize * 5; // Allow 5x single file limit for batch
        if (totalSize > maxTotalSize) {
            results.forEach(result => {
                result.warnings.push(`Total batch size (${this.formatBytes(totalSize)}) exceeds recommended limit`);
            });
        }

        // Check memory constraints for batch processing
        if (window.MemoryMonitor) {
            const batchMemory = results.reduce((total, result) => {
                return total + this.estimateProcessingMemory(result.fileInfo.size);
            }, 0);

            if (!window.MemoryMonitor.canProcess(batchMemory)) {
                results.forEach(result => {
                    result.warnings.push('Batch processing may exceed available memory. Consider processing fewer files at once.');
                });
            }
        }

        return results;
    }

    validateSize(size) {
        return size > 0 && size <= this.maxFileSize;
    }

    validateType(type) {
        return this.supportedTypes.includes(type.toLowerCase());
    }

    isImageType(type) {
        return type && type.startsWith('image/');
    }

    async detectFileType(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const arrayBuffer = e.target.result;
                const uint8Array = new Uint8Array(arrayBuffer, 0, Math.min(arrayBuffer.byteLength, 64));
                
                // Check magic numbers
                for (const [mimeType, signature] of Object.entries(this.magicNumbers)) {
                    if (this.matchesSignature(uint8Array, signature)) {
                        if (mimeType === 'image/tiff-be') {
                            resolve('image/tiff');
                        } else {
                            resolve(mimeType);
                        }
                        return;
                    }
                }

                // Special handling for WebP (needs to check WEBP signature after RIFF)
                if (this.matchesSignature(uint8Array, this.magicNumbers['image/webp'])) {
                    if (uint8Array.length >= 12) {
                        const webpSignature = Array.from(uint8Array.slice(8, 12));
                        if (webpSignature[0] === 0x57 && webpSignature[1] === 0x45 && 
                            webpSignature[2] === 0x42 && webpSignature[3] === 0x50) {
                            resolve('image/webp');
                            return;
                        }
                    }
                }

                resolve(null);
            };

            reader.onerror = () => resolve(null);
            reader.readAsArrayBuffer(file.slice(0, 64));
        });
    }

    async isHEICFile(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const arrayBuffer = e.target.result;
                const uint8Array = new Uint8Array(arrayBuffer);
                
                // Check for HEIC signatures at various offsets
                for (let offset = 4; offset <= Math.min(20, uint8Array.length - 8); offset += 4) {
                    for (const signature of this.heicSignatures) {
                        if (offset + signature.length <= uint8Array.length) {
                            const slice = Array.from(uint8Array.slice(offset, offset + signature.length));
                            if (this.arraysEqual(slice, signature)) {
                                resolve(true);
                                return;
                            }
                        }
                    }
                }
                
                resolve(false);
            };

            reader.onerror = () => resolve(false);
            reader.readAsArrayBuffer(file.slice(0, 64));
        });
    }

    matchesSignature(data, signature) {
        if (data.length < signature.length) return false;
        
        for (let i = 0; i < signature.length; i++) {
            if (data[i] !== signature[i]) return false;
        }
        
        return true;
    }

    arraysEqual(a, b) {
        return a.length === b.length && a.every((val, i) => val === b[i]);
    }

    async validateIntegrity(file, detectedType) {
        // Basic integrity checks
        const result = { isValid: true, errors: [] };

        try {
            // Try to create image element to validate
            if (this.isImageType(detectedType || file.type)) {
                const isValidImage = await this.validateImageIntegrity(file);
                if (!isValidImage) {
                    result.isValid = false;
                    result.errors.push('Image file is corrupted or unreadable');
                }
            }
        } catch (error) {
            result.isValid = false;
            result.errors.push(`Integrity check failed: ${error.message}`);
        }

        return result;
    }

    async validateImageIntegrity(file) {
        return new Promise((resolve) => {
            const img = new Image();
            const url = URL.createObjectURL(file);

            img.onload = () => {
                URL.revokeObjectURL(url);
                resolve(img.naturalWidth > 0 && img.naturalHeight > 0);
            };

            img.onerror = () => {
                URL.revokeObjectURL(url);
                resolve(false);
            };

            // Timeout after 5 seconds
            setTimeout(() => {
                URL.revokeObjectURL(url);
                resolve(false);
            }, 5000);

            img.src = url;
        });
    }

    async validateImageFile(file) {
        const result = { isValid: true, errors: [], warnings: [] };

        try {
            const dimensions = await this.getImageDimensions(file);
            
            if (dimensions) {
                // Check maximum dimensions
                const maxDimension = window.BrowserDetect ? 
                    window.BrowserDetect.capabilities.maxCanvasSize : 16384;

                if (dimensions.width > maxDimension || dimensions.height > maxDimension) {
                    result.warnings.push(`Image dimensions (${dimensions.width}x${dimensions.height}) exceed recommended maximum (${maxDimension}x${maxDimension})`);
                }

                // Check aspect ratio
                const aspectRatio = Math.max(dimensions.width, dimensions.height) / 
                                  Math.min(dimensions.width, dimensions.height);
                
                if (aspectRatio > 10) {
                    result.warnings.push('Extreme aspect ratio detected. Processing may be inefficient.');
                }

                // Check for extremely small images
                if (dimensions.width < 10 || dimensions.height < 10) {
                    result.warnings.push('Image is very small and may not benefit from compression.');
                }
            }
        } catch (error) {
            result.warnings.push('Could not analyze image dimensions');
        }

        return result;
    }

    async getImageDimensions(file) {
        return new Promise((resolve) => {
            const img = new Image();
            const url = URL.createObjectURL(file);

            img.onload = () => {
                URL.revokeObjectURL(url);
                resolve({
                    width: img.naturalWidth,
                    height: img.naturalHeight
                });
            };

            img.onerror = () => {
                URL.revokeObjectURL(url);
                resolve(null);
            };

            img.src = url;
        });
    }

    canConvertHEIC() {
        // Check if HEIC conversion library is available
        return typeof heic2any !== 'undefined';
    }

    estimateProcessingMemory(fileSize) {
        // Rough estimate: file size * 4 for RGBA data + processing overhead
        return fileSize * 6;
    }

    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    setMaxFileSize(size) {
        this.maxFileSize = size;
    }

    addSupportedType(mimeType) {
        if (!this.supportedTypes.includes(mimeType)) {
            this.supportedTypes.push(mimeType);
        }
    }

    removeSupportedType(mimeType) {
        const index = this.supportedTypes.indexOf(mimeType);
        if (index > -1) {
            this.supportedTypes.splice(index, 1);
        }
    }

    getSupportedTypes() {
        return [...this.supportedTypes];
    }
}

// Create global instance
window.FileValidator = new FileValidator();

// Export for modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FileValidator;
}