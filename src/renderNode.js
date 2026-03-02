import React from "react";
import { mergeWithDefaults, getLatestDefaultsVersion } from "./DefaultResolve";

import Page from "./building-components/Page";
import Section from "./building-components/Section";
import Div from "./building-components/Div";
import Row from "./building-components/Row";
import Column from "./building-components/Column";
import Grid from "./building-components/Grid";
import Stack from "./building-components/Stack";
import Text from "./building-components/Text";
import Image from "./building-components/Image";
import Button from "./building-components/Button";
import Card from "./building-components/Card";
import NavigationBar from "./building-components/NavigationBar";
import Footer from "./building-components/Footer";
import Divider from "./building-components/Divider";
import Video from "./building-components/Video";
import Form from "./building-components/Form";
import EmailSubscriptionForm from "./building-components/EmailSubscriptionForm";

// ✅ New components you created
import Header from "./building-components/Header";
import Ul from "./building-components/Ul";
import Li from "./building-components/Li";
import Select from "./building-components/Select";
import Dropdown from "./building-components/Dropdown";
import ShopItemCard from "./building-components/ShopItemCard";
import ShopGrid from "./building-components/ShopGrid";
import ProfileIndicator from "./building-components/ProfileIndicator";

const componentMap = {
  Page,
  Header,
  Section,
  Div, // ✅ replaces Container

  Row,
  Column,
  Grid,
  Stack,

  Text,
  Image,
  Video,

  Button,
  Card,
  Divider,

  Form,
  EmailSubscriptionForm,

  NavigationBar,
  Footer,

  // Lists
  Ul,
  Li,

  // Inputs
  Select,
  Dropdown,

  // Shop presets
  ShopItemCard,
  ShopGrid,

  // Nav preset
  ProfileIndicator,
};

const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);

/**
 * ✅ Convert AI / Firestore component doc -> props that your components expect.
 * - Ensures stack is consistently passed via `stack` prop
 * - Merges DEFAULTS + STORED OVERRIDES using defaultsVersion
 */
function adapt(type, componentDoc = {}, refNode = null) {
  const propsIn = isObj(componentDoc?.props) ? componentDoc.props : {};
  const stylesIn = isObj(componentDoc?.styles) ? componentDoc.styles : {};

  const stackIn =
    (isObj(componentDoc?.stack) ? componentDoc.stack : null) ||
    (isObj(propsIn?.stack) ? propsIn.stack : null) ||
    null;

  // Remove stack from props if AI put it there — keep it only as `stack` prop
  const { stack: _stackInProps, ...propsNoStack } = propsIn;

  const id = String(componentDoc?.id ?? refNode?.id ?? "");
  let resolvedType = String(type ?? componentDoc?.type ?? refNode?.type ?? "");

  // ✅ Back-compat: if old data still says "Container", render Div
  if (resolvedType === "Container") resolvedType = "Div";

  // ✅ resolve defaults version
  const defaultsVersion =
    componentDoc?.defaultsVersion ||
    getLatestDefaultsVersion?.(resolvedType) ||
    "v1";

  // ✅ merge defaults (stored overrides win)
  const merged = mergeWithDefaults(
    resolvedType,
    defaultsVersion,
    propsNoStack,
    stylesIn
  );

  const base = {
    id,
    type: resolvedType,
    defaultsVersion: merged.defaultsVersion,
    props: merged.props || {},
    styles: merged.styles || {},
    stack: stackIn,
  };

  switch (base.type) {
    case "Button": {
      return {
        ...base,
        props: {
          ...base.props,
          text: base.props.text ?? base.props.label ?? "Click",
          href: base.props.href ?? base.props.url ?? "",
          onClick: base.props.onClick ?? base.props.action ?? null,
          className: base.props.className ?? "",
        },
      };
    }

    case "Card": {
      return {
        ...base,
        props: {
          ...base.props,
          title: base.props.title ?? base.props.heading ?? "",
          subtitle: base.props.subtitle ?? base.props.subheading ?? "",
          className: base.props.className ?? "",
        },
      };
    }

    case "Divider": {
      return {
        ...base,
        props: {
          ...base.props,
          orientation: base.props.orientation ?? "horizontal",
          className: base.props.className ?? "",
        },
      };
    }

    case "EmailSubscriptionForm": {
      return {
        ...base,
        props: {
          ...base.props,
          title: base.props.title ?? "Stay Updated",
          subtitle: base.props.subtitle ?? "Get updates to your inbox.",
          placeholder: base.props.placeholder ?? "Enter your email",
          buttonText: base.props.buttonText ?? base.props.ctaText ?? "Subscribe",
          onSubmit: base.props.onSubmit ?? null,
          className: base.props.className ?? "",
        },
      };
    }

    case "Footer": {
      const brand = base.props.brand ?? base.props.brandName ?? "Brand";
      const tagline =
        base.props.tagline ?? base.props.subtitle ?? "Build something great.";

      const columnsRaw = Array.isArray(base.props.columns) ? base.props.columns : [];
      const columns =
        columnsRaw.length > 0
          ? columnsRaw.map((col) => ({
              title: col?.title ?? "",
              links: Array.isArray(col?.links)
                ? col.links.map((l) => ({
                    label: l?.label ?? l?.text ?? "",
                    href: l?.href ?? l?.url ?? "#",
                  }))
                : [],
            }))
          : base.props.columns;

      const copyright =
        base.props.copyright ?? base.props.copyrightText ?? undefined;

      return {
        ...base,
        props: {
          ...base.props,
          brand,
          tagline,
          columns,
          ...(copyright ? { copyright } : {}),
          className: base.props.className ?? "",
        },
      };
    }

    case "Form": {
      const fieldsRaw = Array.isArray(base.props.fields) ? base.props.fields : [];
      const fields =
        fieldsRaw.length > 0
          ? fieldsRaw.map((f) => ({
              name: f?.name ?? "",
              label: f?.label ?? "",
              type: f?.type ?? "text",
              placeholder: f?.placeholder ?? "",
              required: !!f?.required,
            }))
          : base.props.fields;

      return {
        ...base,
        props: {
          ...base.props,
          title: base.props.title ?? "Contact Us",
          subtitle:
            base.props.subtitle ?? "Send us a message and we’ll get back to you.",
          fields,
          submitText: base.props.submitText ?? base.props.buttonText ?? "Send",
          onSubmit: base.props.onSubmit ?? null,
          className: base.props.className ?? "",
        },
      };
    }

    case "Image": {
      return {
        ...base,
        props: {
          ...base.props,
          src: base.props.src ?? base.props.url ?? "",
          alt: base.props.alt ?? "",
          className: base.props.className ?? "",
        },
      };
    }

    case "NavigationBar": {
      const linksRaw = Array.isArray(base.props.links) ? base.props.links : [];
      const links = linksRaw.map((l) => {
        if (typeof l === "string") return { label: l, href: "#" };
        return { label: l?.label ?? l?.text ?? "", href: l?.href ?? l?.url ?? "#" };
      });

      const actionRaw = base.props.action;
      const action =
        actionRaw && typeof actionRaw === "object"
          ? {
              label: actionRaw.label ?? actionRaw.text ?? "",
              href: actionRaw.href ?? actionRaw.url ?? "#",
            }
          : undefined;

      return {
        ...base,
        props: {
          ...base.props,
          brand:
            base.props.brand ?? base.props.brandName ?? base.props.logoText ?? "Brand",
          links,
          ...(action?.label ? { action } : {}),
          className: base.props.className ?? "",
        },
      };
    }

    case "Text": {
      // ✅ If AI sends href/url in props, we move it into styles so your new Text link logic works.
      const hrefFromProps = base.props.href ?? base.props.url ?? "";
      const nextStyles = hrefFromProps
        ? { ...base.styles, href: base.styles.href ?? hrefFromProps }
        : base.styles;

      // keep props clean
      const { href: _href, url: _url, ...propsNoHref } = base.props;

      return {
        ...base,
        styles: nextStyles,
        props: {
          ...propsNoHref,
          text: propsNoHref.text ?? propsNoHref.content ?? propsNoHref.value ?? "",
          variant: propsNoHref.variant ?? "p",
          className: propsNoHref.className ?? "",
        },
      };
    }

    case "Video": {
      return {
        ...base,
        props: {
          ...base.props,
          mode: base.props.mode ?? "embed",
          src: base.props.src ?? base.props.url ?? "",
          poster: base.props.poster ?? "",
          controls: base.props.controls ?? true,
          autoPlay: base.props.autoPlay ?? false,
          muted: base.props.muted ?? true,
          loop: base.props.loop ?? false,
          title: base.props.title ?? "Video",
          className: base.props.className ?? "",
        },
      };
    }

    case "Dropdown": {
      const optionsRaw = Array.isArray(base.props.options) ? base.props.options : [];
      const options = optionsRaw.map((o) => {
        if (typeof o === "string") return { label: o, value: o, href: "" };
        return {
          label: o?.label ?? o?.text ?? "",
          value: o?.value ?? o?.label ?? o?.text ?? "",
          href: o?.href ?? o?.url ?? "",
          onClick: o?.onClick ?? null,
        };
      });

      return {
        ...base,
        props: {
          ...base.props,
          label: base.props.label ?? "",
          name: base.props.name ?? "dropdown",
          value: base.props.value ?? "",
          options,
          onChange: base.props.onChange ?? null,
          className: base.props.className ?? "",
        },
      };
    }

    case "Select": {
      const optionsRaw = Array.isArray(base.props.options) ? base.props.options : [];
      const options = optionsRaw.map((o) => {
        if (typeof o === "string") return { label: o, value: o };
        return { label: o?.label ?? o?.text ?? "", value: o?.value ?? o?.label ?? "" };
      });

      return {
        ...base,
        props: {
          ...base.props,
          label: base.props.label ?? "",
          value: base.props.value ?? "",
          options,
          onChange: base.props.onChange ?? null,
          className: base.props.className ?? "",
        },
      };
    }

    case "ShopGrid": {
      // ✅ your new ShopGrid fetches internally; it needs websiteId/collectionPath only
      return {
        ...base,
        props: {
          ...base.props,
          websiteId: base.props.websiteId ?? "",
          collectionPath: base.props.collectionPath ?? base.props.path ?? "",
          className: base.props.className ?? "",
        },
      };
    }

    case "ShopItemCard": {
      return {
        ...base,
        props: {
          ...base.props,
          name: base.props.name ?? base.props.title ?? "Product",
          description: base.props.description ?? base.props.subtitle ?? "",
          imageSrc: base.props.imageSrc ?? base.props.src ?? base.props.image ?? "",
          imageAlt: base.props.imageAlt ?? base.props.alt ?? "Product image",
          price: base.props.price ?? "",
          compareAtPrice: base.props.compareAtPrice ?? "",
          badge: base.props.badge ?? "",
          href: base.props.href ?? base.props.url ?? "",
          onAddToCart: base.props.onAddToCart ?? null,
          className: base.props.className ?? "",
        },
      };
    }

    // Generic containers: just normalize className
    case "Page":
    case "Header":
    case "Section":
    case "Div":
    case "Row":
    case "Column":
    case "Grid":
    case "Stack":
    case "Ul":
    case "Li":
    case "ProfileIndicator": {
      return {
        ...base,
        props: {
          ...base.props,
          className: base.props.className ?? "",
        },
      };
    }

    default:
      return base;
  }
}

export function renderRefNode(node, componentsById, visited = new Set()) {
  if (!node) return null;

  const id = String(node.id ?? "");
  if (!id) return null;

  // ✅ protect against cycles
  if (visited.has(id)) {
    console.warn("Cycle detected at:", id);
    return null;
  }
  visited.add(id);

  const c = componentsById?.[id] || null;
  let type = String(c?.type ?? node.type ?? "");

  // ✅ Back-compat mapping at render time
  if (type === "Container") type = "Div";

  const Comp = componentMap[type];

  if (!Comp) {
    console.warn("Unknown component type:", type, "node:", node, "doc:", c);
    return null;
  }

  // ✅ If component doc hasn't loaded yet, render nothing (or placeholder)
  if (!c) return null;

  const adapted = adapt(type, c, node);
  const children = Array.isArray(node.children) ? node.children : [];

  return (
    <Comp
      key={id}
      id={id}
      styles={adapted.styles}
      stack={adapted.stack}
      {...(adapted.props || {})}
    >
      {children.map((child) =>
        renderRefNode(child, componentsById, new Set(visited))
      )}
    </Comp>
  );
}

export function renderPageTree(pageTree, componentsById) {
  if (!pageTree) return null;

  // ✅ Support passing the full normalized bundle:
  // { page: {...}, components: [...] }
  const page =
    pageTree?.page && typeof pageTree.page === "object"
      ? pageTree.page
      : pageTree;

  // If someone passed an array, fallback to old behavior
  if (Array.isArray(pageTree)) {
    return pageTree.map((n) => renderRefNode(n, componentsById));
  }

  // Must be a page-like object
  if (!page || typeof page !== "object") return null;

  const pageId = String(page.id || "home");
  const rootId = String(page?.props?.rootId || "root");

  // ✅ Find root node inside page.children
  const rootNode = Array.isArray(page.children)
    ? page.children.find((n) => String(n?.id) === rootId)
    : null;

  if (!rootNode) {
    console.warn(`renderPageTree: missing root node id="${rootId}" in page.children`);
    return null;
  }

  // ✅ Page component doc must exist (your normalizer now enforces this)
  const pageDoc = componentsById?.[pageId];
  if (!pageDoc) {
    console.warn(`renderPageTree: missing Page component doc id="${pageId}"`);
    return null;
  }

  // ✅ Adapt Page doc using your existing adapter
  const adaptedPage = adapt("Page", pageDoc, { id: pageId, type: "Page" });

  // ✅ Render Page as wrapper, rootNode inside
  return (
    <Page
      key={pageId}
      id={pageId}
      styles={adaptedPage.styles}
      stack={adaptedPage.stack}
      {...(adaptedPage.props || {})}
    >
      {renderRefNode(rootNode, componentsById)}
    </Page>
  );
}