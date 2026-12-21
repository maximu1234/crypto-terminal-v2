import {
WEB_HEADER_NAV_ITEMS
} from "./site-header-nav-web.js?v=b0350cb9";

const DESKTOP_EXTRA_ITEMS =
[
{
href: "/script.html",
label: "Скрипт",
match: /^\/script(?:\.html)?\/?$/i
},
{
href: "/algo-trading.html",
label: "АлгоТрейдинг",
match: /^\/algo-trading(?:\.html)?\/?$/i
},
{
href: "/diary/",
label: "Дневник",
match: /^\/diary(?:\/|$)/i
}
];

const BOOKS_NAV_ITEM =
{
href: "/books.html",
label: "Стаканы",
match: /^\/books(?:\.html)?\/?$/i
};

export const DESKTOP_HEADER_NAV_ITEMS =
[
WEB_HEADER_NAV_ITEMS[0],
WEB_HEADER_NAV_ITEMS[1],
BOOKS_NAV_ITEM,
...WEB_HEADER_NAV_ITEMS.slice(2),
...DESKTOP_EXTRA_ITEMS
];
