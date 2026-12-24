import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import {
  DEFAULT_REGION_ID,
  REGION_LIST,
  RegionConfig,
  resolveRegionConfig,
} from './index';

interface RegionContextValue {
  activeRegionId: string;
  region: RegionConfig;
  regions: RegionConfig[];
  setActiveRegionId: (regionId: string) => void;
}

const RegionContext = createContext<RegionContextValue>({
  activeRegionId: DEFAULT_REGION_ID,
  region: resolveRegionConfig(DEFAULT_REGION_ID),
  regions: REGION_LIST,
  setActiveRegionId: () => {},
});

interface RegionProviderProps {
  initialRegionId?: string;
  children: ReactNode;
}

export function RegionProvider({
  initialRegionId = DEFAULT_REGION_ID,
  children,
}: RegionProviderProps) {
  const [activeRegionId, setActiveRegionIdState] = useState<string>(() =>
    resolveRegionConfig(initialRegionId).id,
  );

  const setActiveRegionId = useCallback((nextId: string) => {
    setActiveRegionIdState(resolveRegionConfig(nextId).id);
  }, []);

  const region = useMemo(
    () => resolveRegionConfig(activeRegionId),
    [activeRegionId],
  );

  const value = useMemo<RegionContextValue>(
    () => ({
      activeRegionId: region.id,
      region,
      regions: REGION_LIST,
      setActiveRegionId,
    }),
    [region, setActiveRegionId],
  );

  return (
    <RegionContext.Provider value={value}>{children}</RegionContext.Provider>
  );
}

export function useRegion(): RegionContextValue {
  return useContext(RegionContext);
}
