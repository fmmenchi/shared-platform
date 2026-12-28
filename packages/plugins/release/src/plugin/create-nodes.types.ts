/** The plugin's options in `nx.json`. */
export interface ReleasePluginOptions {
  /**
   * Release only the packages a consumer would receive differently. Off by default: nx then
   * also releases everything that depends on a changed project, dev dependencies included.
   */
  onlyChanged?: boolean;
}
