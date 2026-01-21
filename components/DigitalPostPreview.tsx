import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { DigitalPost } from '../types/post';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CANVAS_WIDTH = SCREEN_WIDTH;
const CANVAS_HEIGHT = SCREEN_WIDTH; // Square aspect ratio

interface DigitalPostPreviewProps {
  post: DigitalPost;
}

export default function DigitalPostPreview({ post }: DigitalPostPreviewProps) {
  // Get canvas layout from post metadata if available
  const canvasLayout = (post as any).canvasLayout || [];
  
  // If no canvas layout, fallback to simple grid
  const items = post.items || [];
  if (canvasLayout.length === 0 && items.length > 0) {
    return (
      <View style={styles.container}>
        <View style={styles.canvas}>
          {items.map((item, index) => {
            const cols = Math.ceil(Math.sqrt(items.length));
            const col = index % cols;
            const row = Math.floor(index / cols);
            const itemSize = CANVAS_WIDTH / cols;
            
            return (
              <View
                key={item.id}
                style={[
                  styles.item,
                  {
                    left: col * itemSize,
                    top: row * itemSize,
                    width: itemSize,
                    height: itemSize,
                  },
                ]}
              >
                {item.imageUrl ? (
                  <ExpoImage
                    source={{ uri: item.imageUrl }}
                    style={styles.itemImage}
                    contentFit="cover"
                  />
                ) : (
                  <View style={styles.itemPlaceholder}>
                    <ExpoImage
                      source={{ uri: 'https://via.placeholder.com/150' }}
                      style={styles.itemImage}
                      contentFit="cover"
                    />
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>
    );
  }

  // Render with canvas layout
  return (
    <View style={styles.container}>
      <View style={styles.canvas}>
        {canvasLayout.map((canvasItem: any) => (
          <View
            key={canvasItem.id}
            style={[
              styles.canvasItem,
              {
                left: (canvasItem.x / (canvasItem.canvasWidth || CANVAS_WIDTH)) * CANVAS_WIDTH,
                top: (canvasItem.y / (canvasItem.canvasHeight || CANVAS_HEIGHT)) * CANVAS_HEIGHT,
                width: (canvasItem.width * canvasItem.scale / (canvasItem.canvasWidth || CANVAS_WIDTH)) * CANVAS_WIDTH,
                height: (canvasItem.height * canvasItem.scale / (canvasItem.canvasHeight || CANVAS_HEIGHT)) * CANVAS_HEIGHT,
                transform: [{ rotate: `${canvasItem.rotation || 0}rad` }],
              },
            ]}
          >
            {canvasItem.imageUrl ? (
              <ExpoImage
                source={{ uri: canvasItem.imageUrl }}
                style={styles.canvasItemImage}
                contentFit="contain"
              />
            ) : (
              <View style={styles.canvasItemPlaceholder}>
                <ExpoImage
                  source={{ uri: 'https://via.placeholder.com/150' }}
                  style={styles.canvasItemImage}
                  contentFit="cover"
                />
              </View>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#fff',
    position: 'relative',
  },
  canvas: {
    width: '100%',
    height: '100%',
    position: 'relative',
    backgroundColor: '#fafafa',
  },
  item: {
    position: 'absolute',
    borderWidth: 0.5,
    borderColor: '#dbdbdb',
  },
  itemImage: {
    width: '100%',
    height: '100%',
  },
  itemPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f0f0f0',
  },
  canvasItem: {
    position: 'absolute',
  },
  canvasItemImage: {
    width: '100%',
    height: '100%',
  },
  canvasItemPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f0f0f0',
  },
});



