import * as THREE from 'three';
import { Asset, type VirtualAssetModule } from 'expo-asset';
import { Image } from 'react-native';

export { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber/native';

type NativeAssetModule = number | string | VirtualAssetModule;

/**
 * Three.TextureLoader uses document.createElementNS and HTMLImageElement, neither
 * of which exists in the native iOS/Android runtime. Expo GL accepts a downloaded
 * Expo Asset as the image data for its native texture upload path instead.
 */
export class ExpoTextureLoader extends THREE.Loader<THREE.Texture, NativeAssetModule> {
  load(
    source: NativeAssetModule,
    onLoad: (texture: THREE.Texture) => void,
    _onProgress?: (event: ProgressEvent) => void,
    onError?: (error: unknown) => void,
  ): THREE.Texture {
    const texture = new THREE.Texture();
    const itemKey = typeof source === 'string' ? source : JSON.stringify(source);
    this.manager.itemStart(itemKey);

    void (async () => {
      try {
        const asset = await Asset.fromModule(source).downloadAsync();
        if (!asset.localUri) {
          throw new Error(`Expo asset did not provide a local file: ${asset.name}.${asset.type}`);
        }

        let width = asset.width ?? 0;
        let height = asset.height ?? 0;
        if (width <= 0 || height <= 0) {
          const dimensions = await Image.getSize(asset.localUri);
          width = dimensions.width;
          height = dimensions.height;
        }
        if (width <= 0 || height <= 0) {
          throw new Error(`Expo image has invalid dimensions: ${asset.name}.${asset.type}`);
        }

        // Expo GL recognizes this native asset-backed data shape during texImage2D.
        texture.image = { data: asset, width, height } as unknown as HTMLImageElement;
        Object.assign(texture, { isDataTexture: true });
        texture.needsUpdate = true;
        onLoad(texture);
        this.manager.itemEnd(itemKey);
      } catch (error) {
        this.manager.itemError(itemKey);
        this.manager.itemEnd(itemKey);
        onError?.(error);
      }
    })();

    return texture;
  }
}
