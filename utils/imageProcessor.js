#!/usr/bin/env node

/**
 * Image Processing Utility for MusicApp
 * Handles image optimization, resizing, and format conversion
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class ImageProcessor {
  constructor() {
    this.inputDir = path.join(__dirname, '../../assets/images');
    this.outputDir = path.join(__dirname, '../../android/app/src/main/res');
    this.iosOutputDir = path.join(__dirname, '../../ios/MusicApp/Images.xcassets');
  }

  /**
   * Check if ImageMagick is installed
   */
  checkDependencies() {
    try {
      execSync('magick -version', { stdio: 'pipe' });
      console.log('✅ ImageMagick found');
      return true;
    } catch (error) {
      console.log('❌ ImageMagick not found. Please install: https://imagemagick.org/');
      return false;
    }
  }

  /**
   * Generate Android app icons from source image
   */
  async generateAndroidIcons(sourceImage) {
    const iconSizes = {
      'mipmap-mdpi': 48,
      'mipmap-hdpi': 72,
      'mipmap-xhdpi': 96,
      'mipmap-xxhdpi': 144,
      'mipmap-xxxhdpi': 192
    };

    console.log('📱 Generating Android icons...');

    for (const [folder, size] of Object.entries(iconSizes)) {
      const outputPath = path.join(this.outputDir, folder, 'ic_launcher.png');
      const outputDir = path.dirname(outputPath);

      // Create directory if it doesn't exist
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      try {
        execSync(`magick "${sourceImage}" -resize ${size}x${size} "${outputPath}"`);
        console.log(`  ✅ ${folder}: ${size}x${size}px`);
      } catch (error) {
        console.log(`  ❌ Failed to generate ${folder}: ${error.message}`);
      }
    }

    // Generate round icon
    const roundIconPath = path.join(this.outputDir, 'mipmap-xhdpi', 'ic_launcher_round.png');
    try {
      execSync(`magick "${sourceImage}" -resize 96x96 \\( +clone -threshold 101% -fill white -draw "circle 48,48 48,0" \\) -channel-fx "| gray=>alpha" "${roundIconPath}"`);
      console.log('  ✅ Round icon generated');
    } catch (error) {
      console.log(`  ❌ Failed to generate round icon: ${error.message}`);
    }
  }

  /**
   * Generate iOS app icons from source image
   */
  async generateIOSIcons(sourceImage) {
    const iconSizes = {
      'AppIcon.appiconset/Icon-20.png': 20,
      'AppIcon.appiconset/Icon-29.png': 29,
      'AppIcon.appiconset/Icon-40.png': 40,
      'AppIcon.appiconset/Icon-58.png': 58,
      'AppIcon.appiconset/Icon-60.png': 60,
      'AppIcon.appiconset/Icon-76.png': 76,
      'AppIcon.appiconset/Icon-80.png': 80,
      'AppIcon.appiconset/Icon-87.png': 87,
      'AppIcon.appiconset/Icon-120.png': 120,
      'AppIcon.appiconset/Icon-152.png': 152,
      'AppIcon.appiconset/Icon-167.png': 167,
      'AppIcon.appiconset/Icon-180.png': 180,
      'AppIcon.appiconset/Icon-1024.png': 1024
    };

    console.log('🍎 Generating iOS icons...');

    for (const [relativePath, size] of Object.entries(iconSizes)) {
      const outputPath = path.join(this.iosOutputDir, relativePath);
      const outputDir = path.dirname(outputPath);

      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      try {
        execSync(`magick "${sourceImage}" -resize ${size}x${size} "${outputPath}"`);
        console.log(`  ✅ ${relativePath}: ${size}x${size}px`);
      } catch (error) {
        console.log(`  ❌ Failed to generate ${relativePath}: ${error.message}`);
      }
    }
  }

  /**
   * Optimize background images
   */
  async optimizeBackgrounds() {
    const backgroundsDir = path.join(this.inputDir, 'backgrounds');
    const optimizedDir = path.join(__dirname, '../../assets/images/optimized');

    if (!fs.existsSync(backgroundsDir)) {
      console.log('⚠️  No backgrounds directory found');
      return;
    }

    if (!fs.existsSync(optimizedDir)) {
      fs.mkdirSync(optimizedDir, { recursive: true });
    }

    const files = fs.readdirSync(backgroundsDir).filter(file =>
      ['.jpg', '.jpeg', '.png', '.webp'].includes(path.extname(file).toLowerCase())
    );

    console.log('🎨 Optimizing background images...');

    for (const file of files) {
      const inputPath = path.join(backgroundsDir, file);
      const outputPath = path.join(optimizedDir, file.replace(path.extname(file), '.webp'));

      try {
        // Optimize and convert to WebP
        execSync(`magick "${inputPath}" -quality 85 -define webp:lossless=false "${outputPath}"`);
        console.log(`  ✅ Optimized: ${file} -> ${path.basename(outputPath)}`);
      } catch (error) {
        console.log(`  ❌ Failed to optimize ${file}: ${error.message}`);
      }
    }
  }

  /**
   * Main processing function
   */
  async process(command = 'all') {
    console.log('🚀 MusicApp Image Processor');
    console.log('==========================');

    if (!this.checkDependencies()) {
      return;
    }

    const iconSource = path.join(this.inputDir, 'icons', 'app-icon.png');

    switch (command) {
      case 'icons':
        if (fs.existsSync(iconSource)) {
          await this.generateAndroidIcons(iconSource);
          await this.generateIOSIcons(iconSource);
        } else {
          console.log('❌ App icon not found at:', iconSource);
          console.log('Please place your app icon as: assets/images/icons/app-icon.png');
        }
        break;

      case 'backgrounds':
        await this.optimizeBackgrounds();
        break;

      case 'all':
      default:
        if (fs.existsSync(iconSource)) {
          await this.generateAndroidIcons(iconSource);
          await this.generateIOSIcons(iconSource);
        } else {
          console.log('⚠️  App icon not found, skipping icon generation');
        }
        await this.optimizeBackgrounds();
        break;
    }

    console.log('✅ Image processing complete!');
  }
}

// CLI interface
if (require.main === module) {
  const args = process.argv.slice(2);
  const command = args[0] || 'all';

  const processor = new ImageProcessor();
  processor.process(command).catch(console.error);
}

module.exports = ImageProcessor;