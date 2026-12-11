import React, { useEffect, useRef, useState } from 'react';
import { Animated, FlatList, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Page } from '../core/model';
import { PdfThumbnail } from '../platform/pdf';
import { theme } from '../theme';
import { Button, Icon, IconButton, s } from './ui';

type Props = {
  open: boolean;
  pages: Page[];
  pdf?: string;
  selected: number;
  editable: boolean;
  onClose: () => void;
  onSelect: (index: number) => void;
  onAdd: () => void;
  /** Delete a page (edit mode, more than one page). */
  onDelete: (index: number) => void;
};

const LIST_ID = 'page-drawer-list';

// Thin, light scrollbar for the page list on the web (the browser default is wide and grey).
if (Platform.OS === 'web' && typeof document !== 'undefined' && !document.getElementById(`${LIST_ID}-style`)) {
  const style = document.createElement('style');
  style.id = `${LIST_ID}-style`;
  style.textContent = `
    #${LIST_ID} { scrollbar-width: thin; scrollbar-color: rgba(100, 116, 139, 0.35) transparent; }
    #${LIST_ID}::-webkit-scrollbar { width: 6px; }
    #${LIST_ID}::-webkit-scrollbar-track { background: transparent; }
    #${LIST_ID}::-webkit-scrollbar-thumb { background: rgba(100, 116, 139, 0.35); border-radius: 3px; }
    /* the delete button shows when the pointer is over its page card (or it has keyboard focus) */
    [data-page-delete] { opacity: 0; transition: opacity 120ms; }
    [data-page-card]:hover [data-page-delete], [data-page-delete]:focus-visible { opacity: 1; }
    [data-page-delete]:hover { border-color: var(--c-danger) !important; }
  `;
  document.head.appendChild(style);
}

export default function PageDrawer({
  open,
  pages,
  pdf,
  selected,
  editable,
  onClose,
  onSelect,
  onAdd,
  onDelete,
}: Props) {
  const canDelete = editable && pages.length > 1;
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(320, Math.max(260, width * 0.62));
  const progress = useRef(new Animated.Value(0)).current;
  const [rendered, setRendered] = useState(open);

  useEffect(() => {
    if (open) setRendered(true);
    Animated.timing(progress, { toValue: open ? 1 : 0, duration: 240, useNativeDriver: true }).start(({ finished }) => {
      if (finished && !open) setRendered(false);
    });
  }, [open, progress]);

  if (!rendered) return null;
  return (
    <View style={styles.layer} accessibilityViewIsModal={open}>
      <Animated.View style={[styles.scrim, { opacity: progress }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="페이지 목록 닫기"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View
        style={[
          styles.drawer,
          {
            width: drawerWidth,
            transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-drawerWidth, 0] }) }],
          },
          Platform.OS === 'web' && (styles.webBlur as any),
        ]}
      >
        <View style={styles.heading}>
          <Text style={s.h2}>페이지</Text>
          <IconButton name="x" label="페이지 목록 닫기" onPress={onClose} />
        </View>
        <FlatList
          nativeID={LIST_ID}
          data={pages}
          style={{ flex: 1 }}
          keyExtractor={(item) => item.id}
          initialNumToRender={5}
          maxToRenderPerBatch={4}
          windowSize={3}
          contentContainerStyle={styles.list}
          renderItem={({ item, index }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${index + 1}쪽 ${item.title}`}
              accessibilityState={{ selected: index === selected }}
              onPress={() => onSelect(index)}
              style={[styles.page, index === selected && styles.selected]}
              {...({ dataSet: { pageCard: '1' } } as any)}
            >
              <View pointerEvents="none" style={styles.thumbnail}>
                {pdf && item.pdfPage ? (
                  <PdfThumbnail uri={pdf} page={item.pdfPage} />
                ) : (
                  <View style={styles.blank}>
                    <Text numberOfLines={2} style={styles.blankText}>
                      {item.title}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.pageLabel}>{index + 1}쪽</Text>
              {canDelete && (
                // Web shows it while the pointer is over the card (CSS above); touch devices always show it.
                <Pressable
                  {...({ dataSet: { pageDelete: '1' } } as any)}
                  accessibilityRole="button"
                  accessibilityLabel={`${index + 1}쪽 삭제`}
                  onPress={() => onDelete(index)}
                  style={styles.delete}
                >
                  <Icon name="trash-2" size={15} color={theme.colors.danger} />
                </Pressable>
              )}
            </Pressable>
          )}
        />
        {editable && (
          <View style={styles.footer}>
            <Button variant="ghost" icon="plus" onPress={onAdd}>
              페이지 추가
            </Button>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject, zIndex: 30, flexDirection: 'row' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: theme.glass.scrim },
  drawer: {
    height: '100%',
    backgroundColor: theme.glass.panel,
    borderRightWidth: 1,
    borderRightColor: theme.glass.rim,
    shadowColor: '#1E293B',
    shadowOpacity: 0.18,
    shadowRadius: 22,
    shadowOffset: { width: 8, height: 0 },
    elevation: 14,
  },
  webBlur: { backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' } as any,
  heading: {
    height: 70,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
  },
  list: { padding: 16, gap: 10 },
  page: {
    padding: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    backgroundColor: theme.glass.drawer,
    gap: 8,
  },
  delete: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadowColor: '#0B1220',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  selected: { borderColor: theme.colors.primary, backgroundColor: theme.colors.soft },
  thumbnail: {
    height: 150,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 7,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blank: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: theme.colors.subtle,
  },
  blankText: { fontSize: 17, fontWeight: '600', color: theme.colors.text, textAlign: 'center' },
  pageLabel: { fontSize: 14, fontWeight: '600', color: theme.colors.text },
  footer: { padding: 14, borderTopWidth: 1, borderColor: theme.colors.border },
});
