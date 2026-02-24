import React from "react";
import { mergeWithDefaults, getLatestDefaultsVersion } from "./DefaultResolve";

import Page from "./building-components/Page";
import Section from "./building-components/Section";
import Grid from "./building-components/Grid";
import Stack from "./building-components/Stack";
import Text from "./building-components/Text";
import Image from "./building-components/Image";
import Button from "./building-components/Button";
import Card from "./building-components/Card";
import NavigationBar from "./building-components/NavigationBar";
import Footer from "./building-components/Footer";
import Column from "./building-components/Column";
import Row from "./building-components/Row";
import Container from "./building-components/Container";

// ✅ add your newer components to the renderer map
import Divider from "./building-components/Divider";
import Video from "./building-components/Video";
import Form from "./building-components/Form";
import EmailSubscriptionForm from "./building-components/EmailSubscriptionForm";


const componentMap = {
  Page,
  Section,
  Container,
  Row,
  Column,
  Grid,
  Stack,
  Text,
  Image,
  Button,
  Card,
  NavigationBar,
  Footer,
  Divider,
  Video,
  Form,
  EmailSubscriptionForm,
};

/**
 * ✅ Convert AI / Firestore component doc -> props that your preset components expect.
 * - Normalizes prop names (content->text, url->href)
 * - Ensures stack is consistently passed via `stack` prop
 * - ✅ Merges DEFAULTS + STORED OVERRIDES (Option A) using defaultsVersion
 */
function adapt(type, componentDoc = {}, refNode = null) {
  const propsIn =
    componentDoc?.props && typeof componentDoc.props === "object"
      ? componentDoc.props
      : {};
  const stylesIn =
    componentDoc?.styles && typeof componentDoc.styles === "object"
      ? componentDoc.styles
      : {};

  const stackIn =
    (componentDoc?.stack && typeof componentDoc.stack === "object"
      ? componentDoc.stack
      : null) ||
    (propsIn?.stack && typeof propsIn.stack === "object" ? propsIn.stack : null) ||
    null;

  // Remove stack from props if AI put it there — keep it only as `stack` prop
  const { stack: _stackInProps, ...propsNoStack } = propsIn;

  const id = String(componentDoc?.id ?? refNode?.id ?? "");
  const resolvedType = String(type ?? componentDoc?.type ?? refNode?.type ?? "");

  // ✅ resolve which defaults version to use for this component
  const defaultsVersion =
    componentDoc?.defaultsVersion ||
    getLatestDefaultsVersion?.(resolvedType) ||
    "v1";

  // ✅ merge defaults at render-time (stored overrides win)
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
    props: merged.props,
    styles: merged.styles,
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

    case "Column": {
      return {
        ...base,
        props: {
          ...base.props,
          className: base.props.className ?? "",
        },
      };
    }

    case "Container": {
      return {
        ...base,
        props: {
          ...base.props,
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
      // Allow a few alternative keys from AI
      const brand = base.props.brand ?? base.props.brandName ?? "Brand";
      const tagline = base.props.tagline ?? base.props.subtitle ?? "Build something great.";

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
        base.props.copyright ??
        base.props.copyrightText ??
        undefined;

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
          subtitle: base.props.subtitle ?? "Send us a message and we’ll get back to you.",
          fields,
          submitText: base.props.submitText ?? base.props.buttonText ?? "Send",
          onSubmit: base.props.onSubmit ?? null,
          className: base.props.className ?? "",
        },
      };
    }

    case "Grid": {
      return {
        ...base,
        props: {
          ...base.props,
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
        return {
          label: l?.label ?? l?.text ?? "",
          href: l?.href ?? l?.url ?? "#",
        };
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
          brand: base.props.brand ?? base.props.brandName ?? base.props.logoText ?? "Brand",
          links,
          ...(action?.label ? { action } : {}),
          className: base.props.className ?? "",
        },
      };
    }

    case "Page": {
      return {
        ...base,
        props: {
          ...base.props,
          className: base.props.className ?? "",
        },
      };
    }

    case "Row": {
      return {
        ...base,
        props: {
          ...base.props,
          className: base.props.className ?? "",
        },
      };
    }

    case "Section": {
      return {
        ...base,
        props: {
          ...base.props,
          className: base.props.className ?? "",
        },
      };
    }

    case "Stack": {
      return {
        ...base,
        props: {
          ...base.props,
          className: base.props.className ?? "",
        },
      };
    }

    case "Text": {
      return {
        ...base,
        props: {
          ...base.props,
          text: base.props.text ?? base.props.content ?? base.props.value ?? "",
          variant: base.props.variant ?? "p",
          className: base.props.className ?? "",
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
  const type = String(c?.type ?? node.type ?? "");
  const Comp = componentMap[type];

  if (!Comp) {
    console.warn("Unknown component type:", type, "node:", node, "doc:", c);
    return null;
  }

  // ✅ If component doc hasn't loaded yet, render nothing (or a placeholder)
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
      {children.map((child) => renderRefNode(child, componentsById, new Set(visited)))}
    </Comp>
  );
}

export function renderPageTree(pageTree, componentsById) {
  if (!pageTree) return null;
  if (Array.isArray(pageTree)) return pageTree.map((n) => renderRefNode(n, componentsById));
  if (typeof pageTree === "object") return renderRefNode(pageTree, componentsById);
  return null;
}