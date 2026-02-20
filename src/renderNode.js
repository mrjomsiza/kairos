import React from "react";

import Page from "../building-components/Page";
import Section from "../building-components/Section";
import Container from "../building-components/Container";
import Grid from "../building-components/Grid";
import Stack from "../building-components/Stack";
import Text from "../building-components/Text";
import Image from "../building-components/Image";
import Button from "../building-components/Button";
import Card from "../building-components/Card";
import NavigationBar from "../building-components/NavigationBar";
import Footer from "../building-components/Footer";

const map = {
  Page,
  Section,
  Container,
  Grid,
  Stack,
  Text,
  Image,
  Button,
  Card,
  NavigationBar,
  Footer,
};

export function renderNode(node) {
  if (!node) return null;

  const Comp = map[node.type];
  if (!Comp) return null;

  const children = Array.isArray(node.children)
    ? node.children.map((child) => renderNode(child))
    : null;

  return (
    <Comp
      key={node.id}
      id={node.id}
      {...(node.props || {})}
      styles={node.styles || {}}
      stack={node.stack}
    >
      {children}
    </Comp>
  );
}