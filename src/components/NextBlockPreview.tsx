/**
 * Next Block Preview Component
 * Shows the next block that will appear with original assets
 */

import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { getBlockShape } from '../utils/blockTypes';
import { Images, getCellImage } from '../constants/assets';

interface NextBlockPreviewProps {
  /** Block type index */
  blockType: number;
  /** Cell size in pixels */
  cellSize?: number;
}

/**
 * Next Block Preview Component
 * @param props - Component props
 * @returns Rendered next block preview
 */
export function NextBlockPreview({ blockType, cellSize = 18 }: NextBlockPreviewProps) {
  const blockShape = getBlockShape(blockType, 0);

  return (
    <View style={styles.container}>
      <View style={styles.preview}>
        {blockShape.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((cell, colIndex) => (
              <View
                key={colIndex}
                style={[
                  styles.cell,
                  {
                    width: cellSize,
                    height: cellSize
                  }
                ]}
              >
                {cell === 1 && (
                  <Image
                    source={getCellImage(blockType)}
                    style={[
                      styles.cellImage,
                      {
                        width: cellSize,
                        height: cellSize
                      }
                    ]}
                    resizeMode="contain"
                  />
                )}
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4
  },
  preview: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 4
  },
  row: {
    flexDirection: 'row'
  },
  cell: {
    overflow: 'hidden'
  },
  cellImage: {
    backgroundColor: 'transparent'
  }
});
