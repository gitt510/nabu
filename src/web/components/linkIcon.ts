import { GitPullRequestIcon, type IconComponent, LinkIcon, TicketIcon } from "./ui";

/** link の URL から、何を指すかの icon を選ぶ：GitHub の PR、GitHub の issue や Wrike の ticket、それ以外 */
export const linkIcon = (u: string): IconComponent => {
  if (/^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\//.test(u)) return GitPullRequestIcon;
  if (/^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\//.test(u) || /^https:\/\/[^/]*wrike\./.test(u))
    return TicketIcon;
  return LinkIcon;
};
