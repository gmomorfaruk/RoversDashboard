import 'leaflet';

declare module 'leaflet' {
  interface TileLayer {
    saveTiles(bounds: LatLngBounds, zoomlevels: number[]): void;
    _tilesforSave: any;
  }

  namespace control {
    function savetiles(
      baseLayer: TileLayer,
      options: {
        zoomlevels: number[];
        confirm(layer: TileLayer, successCallback: () => void): void;
        confirmRemoval(layer: TileLayer, successCallback: () => void): void;
        saveText: string;
        rmText: string;
      }
    ): Control;
  }
}