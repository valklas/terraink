import { useCallback, useMemo } from "react";
import { getPosterLayoutOptions } from "@/features/poster/application/posterLayoutOptions";
import { formatCoordinates } from "@/shared/geo/posterBounds";
import { resolvePosterNames } from "@/features/poster/domain/posterNames";
import i18n from "@/core/i18n";
import { usePosterContext } from "@/features/poster/ui/PosterContext";
import type { ExportFormat } from "@/features/export/domain/types";
import { captureMapAsCanvas } from "@/features/export/infrastructure/mapExporter";
import { compositeExport } from "@/features/poster/infrastructure/renderer";
import { resolveCanvasSize } from "@/features/poster/infrastructure/renderer/canvas";
import { getAllMarkerIcons } from "@/features/markers/infrastructure/iconRegistry";
import { ensureFont } from "@/core/services";
import {
  createPngBlob,
  createPdfBlobFromCanvas,
  createLayeredSvgBlobFromMap,
  createPosterFilename,
  loadFileNameParts,
  triggerDownloadBlob,
} from "@/core/services";
import { resolveFileThemeName } from "@/features/export/domain/fileName";
import {
  CM_PER_INCH,
  DEFAULT_POSTER_WIDTH_CM,
  DEFAULT_POSTER_HEIGHT_CM,
} from "@/core/config";

/**
 * Provides handlers for exporting the live poster preview as PNG or PDF.
 *
 * Flow:
 * 1. Resize MapLibre container to full export resolution.
 * 2. Wait for tiles at new resolution.
 * 3. Snapshot the WebGL canvas.
 * 4. Composite fades + text onto the snapshot.
 * 5. Download.
 */
export function useExport() {
  const { state, dispatch, effectiveTheme, mapRef } = usePosterContext();
  const { form } = state;
  const fileThemeName = resolveFileThemeName(form.theme, state.savedThemes);
  const hasVisibleMarkers = form.showMarkers && state.markers.length > 0;
  const visibleRoutes = useMemo(
    () =>
      form.showRoutes
        ? state.routes.filter((route) => route.visible)
        : [],
    [form.showRoutes, state.routes],
  );
  const hasVisibleOverlays = hasVisibleMarkers || visibleRoutes.length > 0;

  const exportPoster = useCallback(
    async (format: ExportFormat, options?: { downscale?: boolean }) => {
      const map = mapRef.current;
      if (!map) {
        dispatch({ type: "SET_ERROR", error: i18n.t("export.errors.mapNotReady") });
        return;
      }

      dispatch({ type: "SET_EXPORT_STATUS", exporting: true });

      try {
        // Ensure font is loaded before compositing text
        if (form.showPosterText && form.fontFamily.trim()) {
          await ensureFont(form.fontFamily.trim());
        }

        const widthCm = Number(form.width) || DEFAULT_POSTER_WIDTH_CM;
        const heightCm = Number(form.height) || DEFAULT_POSTER_HEIGHT_CM;
        const dpi = 300;
        const widthInches = widthCm / CM_PER_INCH;
        const heightInches = heightCm / CM_PER_INCH;

        const size = resolveCanvasSize(widthInches, heightInches, options?.downscale ?? true);

        const lat = Number(form.latitude) || 0;
        const lon = Number(form.longitude) || 0;
        const coordinateText = form.showCoordinates
          ? formatCoordinates(lat, lon, {
              format: form.coordinateFormat,
              separator: form.coordinateSeparator,
            })
          : "";

        // Same title / subtitle as the preview shows at this zoom.
        const posterNames = resolvePosterNames({
          city: form.displayCity,
          country: form.displayCountry,
          continent: form.displayContinent,
          location: form.location,
          customTitle: form.posterTitle,
          customSubtitle: form.posterSubtitle,
          overrides: state.displayNameOverrides,
          zoom: state.mapZoom,
        });

        if (format === "svg") {
          const svgBlob = await createLayeredSvgBlobFromMap({
            map,
            exportWidth: size.width,
            exportHeight: size.height,
            theme: effectiveTheme,
            center: { lat, lon },
            displayCity: posterNames.title,
            displayCountry: posterNames.subtitle,
            fontFamily: form.fontFamily.trim(),
            showPosterText: form.showPosterText,
            coordinateText,
            showOverlay: form.showMarkers,
            includeCredits: form.includeCredits,
            includeOsmAttribution: form.includeOsmAttribution,
            posterLayout: getPosterLayoutOptions(form),
            markers: hasVisibleMarkers ? state.markers : [],
            markerIcons: hasVisibleOverlays
              ? getAllMarkerIcons(state.customMarkerIcons)
              : [],
            routes: visibleRoutes,
          });
          const svgFilename = createPosterFilename({
            ...posterNames,
            themeName: fileThemeName,
            parts: loadFileNameParts(),
            extension: "svg",
          });
          await triggerDownloadBlob(svgBlob, svgFilename);
          dispatch({ type: "SET_EXPORT_STATUS", exporting: false });
          return;
        }

        // 1. Capture map at full export resolution
        const {
          canvas: mapCanvas,
          markerProjection,
          markerScaleX,
          markerScaleY,
          markerSizeScale,
        } = await captureMapAsCanvas(map, size.width, size.height);

        // 2. Composite fades + text
        const { canvas } = await compositeExport(mapCanvas, {
          theme: effectiveTheme,
          center: { lat, lon },
          widthInches,
          heightInches,
          displayCity: posterNames.title,
          displayCountry: posterNames.subtitle,
          fontFamily: form.fontFamily.trim(),
          showPosterText: form.showPosterText,
          coordinateText,
          showOverlay: form.showMarkers,
          includeCredits: form.includeCredits,
          includeOsmAttribution: form.includeOsmAttribution,
          posterLayout: getPosterLayoutOptions(form),
          markers: hasVisibleMarkers ? state.markers : [],
          markerIcons: hasVisibleOverlays
            ? getAllMarkerIcons(state.customMarkerIcons)
            : [],
          markerProjection: hasVisibleOverlays ? markerProjection : undefined,
          markerScaleX: hasVisibleOverlays ? markerScaleX : undefined,
          markerScaleY: hasVisibleOverlays ? markerScaleY : undefined,
          markerSizeScale: hasVisibleOverlays ? markerSizeScale : undefined,
          routes: visibleRoutes,
        });

        // 3. Download
        const filename = createPosterFilename({
          ...posterNames,
          themeName: fileThemeName,
          parts: loadFileNameParts(),
          extension: format,
        });

        if (format === "pdf") {
          const pdfBlob = createPdfBlobFromCanvas(canvas, {
            widthCm,
            heightCm,
          });
          await triggerDownloadBlob(pdfBlob, filename);
        } else {
          const pngBlob = await createPngBlob(canvas, dpi);
          await triggerDownloadBlob(pngBlob, filename);
        }

        dispatch({ type: "SET_EXPORT_STATUS", exporting: false });
      } catch (err) {
        const message = err instanceof Error ? err.message : i18n.t("export.errors.exportFailed");
        dispatch({ type: "SET_EXPORT_STATUS", exporting: false, error: message });
      }
    },
    [
      mapRef,
      form,
      effectiveTheme,
      dispatch,
      hasVisibleMarkers,
      hasVisibleOverlays,
      visibleRoutes,
      state.markers,
      state.customMarkerIcons,
      state.displayNameOverrides,
      state.mapZoom,
      fileThemeName,
    ],
  );

  const handleDownloadPng = useCallback(
    () => exportPoster("png"),
    [exportPoster],
  );

  const handleDownloadPdf = useCallback(
    () => exportPoster("pdf"),
    [exportPoster],
  );

  const handleDownloadSvg = useCallback(
    () => exportPoster("svg"),
    [exportPoster],
  );

  return {
    isExporting: state.isExporting,
    exportPoster,
    handleDownloadPng,
    handleDownloadPdf,
    handleDownloadSvg,
  };
}
