// Image Compression Worker
// This worker handles image compression in a separate thread to avoid blocking the UI

self.onmessage = async function(e) {
    const { file, options } = e.data;
    
    try {
        const result = await compressImageInWorker(file, options);
        self.postMessage({ success: true, result });
    } catch (error) {
        self.postMessage({ success: false, error: error.message });
    }
};

async function compressImageInWorker(file, options) {
    // Default options
    const defaultOptions = {
        quality: 0.8,
        maxWidth: null,
        maxHeight: null,
        outputFormat: 'auto',
        maintainAspectRatio: true,
        backgroundColor: '#FFFFFF'
    };
    
    const opts = { ...defaultOptions, ...options };
    
    return new Promise((resolve, reject) => {
        // Create image from file
        const img = new Image();
        const canvas = new OffscreenCanvas(1, 1);
        const ctx = canvas.getContext('2d');
        
        img.onload = () => {
            try {
                URL.revokeObjectURL(img.src);
                
                // Calculate dimensions
                const dimensions = calculateDimensions(img.naturalWidth, img.naturalHeight, opts);
                
                // Set canvas size
                canvas.width = dimensions.width;
                canvas.height = dimensions.height;
                
                // Configure rendering
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                
                // Set background for JPEG
                const outputFormat = determineOutputFormat(file, opts);
                if (outputFormat === 'image/jpeg') {
                    ctx.fillStyle = opts.backgroundColor;
                    ctx.fillRect(0, 0, dimensions.width, dimensions.height);
                }
                
                // Draw image
                ctx.drawImage(img, 0, 0, dimensions.width, dimensions.height);
                
                // Convert to blob
                canvas.convertToBlob({
                    type: outputFormat,
                    quality: opts.quality
                }).then(blob => {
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
                        processedInWorker: true
                    };
                    resolve(result);
                }).catch(error => {
                    reject(new Error('Failed to convert canvas to blob in worker'));
                });
                
            } catch (error) {
                reject(error);
            }
        };
        
        img.onerror = () => {
            URL.revokeObjectURL(img.src);
            reject(new Error('Failed to load image in worker'));
        };
        
        // Load image
        img.src = URL.createObjectURL(file);
    });
}

function calculateDimensions(originalWidth, originalHeight, options) {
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

function determineOutputFormat(file, options) {
    if (options.outputFormat !== 'auto') {
        return options.outputFormat;
    }

    // In worker context, we have limited browser detection
    // So we use a simpler fallback strategy
    
    // For PNG images with potential transparency, keep as PNG
    if (file.type === 'image/png') {
        return 'image/png';
    }
    
    // Default to JPEG for photos
    return 'image/jpeg';
}

// Error handling for unsupported features in worker context
self.onerror = function(error) {
    console.error('Worker error:', error);
    self.postMessage({ 
        success: false, 
        error: 'Worker encountered an error: ' + error.message 
    });
};