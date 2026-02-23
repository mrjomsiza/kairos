import React from "react";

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

const map = {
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
};

export function renderRefNode(node, componentsById) {
  // ✅ safety
  if (!node) return null;
  if (!componentsById) return null;

  // node = ref node: { id, type, children }
  // componentsById[id] = full component doc: { id, type, props, styles, stack? }
  const c = componentsById?.[node.id];
  if (!c) return null;

  const Comp = map?.[c.type];
  if (!Comp) {
    console.warn("Unknown component type:", c.type, "for node:", c);
    return null;
  }

  return (
    <Comp
      key={c.id}
      id={c.id}
      styles={c.styles}
      stack={c.stack}
      {...(c.props || {})}   // ✅ pass normal props instead of props={...}
    >
      {Array.isArray(node.children)
        ? node.children.map((child) => renderRefNode(child, componentsById))
        : null}
    </Comp>
  );
}