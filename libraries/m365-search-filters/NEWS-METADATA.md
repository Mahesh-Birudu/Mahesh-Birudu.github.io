# News metadata integration (1.0.13)

The News results template reads Channel from `RefinableString54` and Article Importance from `RefinableString59`. Both are mapped to the source taxonomy crawled properties and contain indexed `L0|#0<guid>|<label>` segments.

Render `<m365-taxonomy-labels hidden data-values="{{item.RefinableString54}};{{item.RefinableString59}}"></m365-taxonomy-labels>` in each result. This inert component populates a bounded session cache and refreshes filter display labels. It makes no API requests and preserves the original PnP filter tokens. Labels are learned from returned result records and retained across paging in the same session.

The deployed template is `/sites/metrics/SiteAssets/Search_NewsResults_EN.fixed.html`. Load this extensibility library in PnP Search Filters on the same page. The label component is registered globally when the library loads.

Observed validation: Germany returned two news articles; Press Release returned Events. All eight Channel labels displayed correctly. Created date labels remain formatted. Tests: 21 passed; production build and packaging passed.
