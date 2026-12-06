import type { ElementType, ReactNode } from "react";
import { cn } from "./cn";

export type SiteFooterLink = {
	label: string;
	href: string;
};

export type SiteFooterColumn = {
	title: string;
	links: SiteFooterLink[];
};

export type SiteFooterSocial = {
	label: string;
	href: string;
	icon: ReactNode;
};

export type SiteFooterProps = {
	logo: ReactNode;
	columns: SiteFooterColumn[];
	warning: string;
	socials?: SiteFooterSocial[];
	/** app-specific outer spacing, for example the mobile dock inset in minotaur */
	className?: string;
	/** client-side link, the wiki uses plain anchors */
	linkComponent?: ElementType;
};

export function SiteFooter({ logo, columns, warning, socials, className, linkComponent }: SiteFooterProps) {
	const Link = linkComponent ?? "a";

	return (
		<footer
			className={cn(
				`mt-auto flex h-full min-h-0 w-full items-center rounded-t-xl justify-center border-t border-green-700/30
        bg-gradient-to-br from-green-900/50 via-green-900/40 to-green-950/40 p-3 text-neutral-100 lg:min-h-40 lg:p-4`,
				className,
			)}
		>
			<div className="flex h-full w-full max-w-[clamp(420px,80vw,1200px)] flex-col items-center justify-center gap-4 px-2 sm:px-0">
				<div className="flex h-full w-full flex-col justify-between gap-4 lg:flex-row lg:items-start">
					<div className="flex h-full w-full flex-col items-start gap-4 lg:w-1/3">
						{logo}
						{socials && socials.length > 0 ? (
							<div className="flex items-center gap-2">
								{socials.map((social) => (
									<a
										key={social.href}
										href={social.href}
										target="_blank"
										rel="noopener noreferrer"
										aria-label={social.label}
										className="flex items-center justify-center rounded-md bg-neutral-600/40 p-2 transition-colors duration-150 hover:bg-neutral-600/60"
									>
										{social.icon}
									</a>
								))}
							</div>
						) : null}
					</div>
					<div className="grid w-full auto-rows-auto grid-cols-1 gap-4 lg:w-2/3 lg:grid-cols-3 lg:grid-rows-none">
						{columns.map((column) => (
							<div key={column.title} className="flex min-w-0 flex-col gap-1 *:w-fit">
								<p className="truncate font-semibold">{column.title}</p>
								<div className="flex min-w-0 flex-col gap-1 *:truncate">
									{column.links.map((link) => (
										<Link
											key={`${link.href}-${link.label}`}
											href={link.href}
											className="text-neutral-300 transition-colors hover:text-white"
										>
											{link.label}
										</Link>
									))}
								</div>
							</div>
						))}
					</div>
				</div>
				<p className="text-wrap text-sm text-neutral-400">{warning}</p>
			</div>
		</footer>
	);
}

export type ProjectFooterLabels = {
	project: {
		title: string;
		news: string;
		team: string;
		servers: string;
		rules: string;
	};
	game: {
		title: string;
		map: string;
		store: string;
		ratings: string;
		wiki: string;
	};
	help: {
		title: string;
		support: string;
		report: string;
		contacts: string;
		privacy: string;
	};
};

export type ProjectFooterUrls = {
	/** App host, or an empty string for same-app links. */
	app: string;
	landing: string;
	api: string;
	wiki: string;
};

type ProjectFooterProps = Omit<SiteFooterProps, "columns"> & {
	labels: ProjectFooterLabels;
	urls: ProjectFooterUrls;
};

const projectFooterUrl = (base: string, path: string) => `${base.replace(/\/+$/, "")}${path}`;

/** One canonical link set for the app and the wiki; the landing keeps its own footer. */
export function ProjectFooter({ labels, urls, ...props }: ProjectFooterProps) {
	const columns: SiteFooterColumn[] = [
		{
			title: labels.project.title,
			links: [
				{ label: labels.project.news, href: projectFooterUrl(urls.app, "/news") },
				{ label: labels.project.team, href: projectFooterUrl(urls.app, "/join") },
				{ label: labels.project.servers, href: projectFooterUrl(urls.landing, "/servers") },
				{ label: labels.project.rules, href: projectFooterUrl(urls.landing, "/rules") },
			],
		},
		{
			title: labels.game.title,
			links: [
				{ label: labels.game.map, href: projectFooterUrl(urls.app, "/map") },
				{ label: labels.game.store, href: projectFooterUrl(urls.app, "/store") },
				{ label: labels.game.ratings, href: projectFooterUrl(urls.app, "/ratings") },
				{ label: labels.game.wiki, href: urls.wiki },
			],
		},
		{
			title: labels.help.title,
			links: [
				{ label: labels.help.support, href: projectFooterUrl(urls.landing, "/support") },
				{ label: labels.help.report, href: projectFooterUrl(urls.app, "/report") },
				{ label: labels.help.contacts, href: projectFooterUrl(urls.api, "/misc/contacts") },
				{ label: labels.help.privacy, href: projectFooterUrl(urls.api, "/misc/privacy") },
			],
		},
	];

	return <SiteFooter {...props} columns={columns} />;
}
