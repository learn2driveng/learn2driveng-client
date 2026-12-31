import { useNavigation } from "expo-router";
import { useEffect, type RefObject } from "react";

type ScrollableView = {
  scrollTo?: (options: { y: number; animated?: boolean }) => void;
};

type TabNavigation = {
  addListener: (event: "tabPress", callback: () => void) => () => void;
  getParent: () => TabNavigation | undefined;
  getState: () => { type?: string };
  isFocused: () => boolean;
};

export function useTabPressScrollToTop(
  ref: RefObject<ScrollableView | null>,
) {
  const navigation = useNavigation() as unknown as TabNavigation;

  useEffect(() => {
    const tabNavigations: TabNavigation[] = [];
    let current: TabNavigation | undefined = navigation;

    while (current) {
      if (current.getState()?.type === "tab") {
        tabNavigations.push(current);
      }
      current = current.getParent();
    }

    if (tabNavigations.length === 0) {
      return;
    }

    const timeouts: ReturnType<typeof setTimeout>[] = [];

    const scrollToTop = () => {
      if (!navigation.isFocused()) {
        return;
      }
      ref.current?.scrollTo?.({ y: 0, animated: false });
    };

    const unsubscribers = tabNavigations.map((tab) =>
      tab.addListener("tabPress", () => {
        scrollToTop();
        requestAnimationFrame(scrollToTop);
        timeouts.push(setTimeout(scrollToTop, 50));
      }),
    );

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      timeouts.forEach((timeout) => clearTimeout(timeout));
    };
  }, [navigation, ref]);
}
