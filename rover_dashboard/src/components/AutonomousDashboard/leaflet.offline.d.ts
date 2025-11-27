// leaflet.offline.d.ts
import * as L from 'leaflet';

declare module 'leaflet' {
  namespace TileLayer {
    interface Offline extends L.TileLayer {
      saveTiles(
        bounds: L.LatLngBoundsExpression,
        zoomLevels: number[],
      ): Promise<void>;
      getTileUrls(
        bounds: L.LatLngBoundsExpression,
        zoom: number,
      ): { x: number; y: number; z: number }[];
    }

    function offline(
      url: string,
      options?: L.TileLayerOptions,
    ): Offline;
  }

  // Extend control namespace for savetiles control
  namespace control {
    function savetiles(
      layer: L.TileLayer,
      options?: {
        zoomlevels?: number[];
        confirm?: (layer: L.TileLayer, successCallback: () => void) => void;
        confirmRemoval?: (layer: L.TileLayer, successCallback: () => void) => void;
        saveText?: string;
        rmText?: string;
      },
    ): L.Control;
  }
}