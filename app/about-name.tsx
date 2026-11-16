import { Redirect } from 'expo-router';

/** Legacy route: the name note now lives as an optional line inside the oasis stage. */
export default function AboutName() {
  return <Redirect href="/map" />;
}
