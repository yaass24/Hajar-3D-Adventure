import { Redirect } from 'expo-router';

/** Old link: the encyclopedia's facts are now the ordered instructions inside each stage. */
export default function Encyclopedia() {
  return <Redirect href="/map" />;
}
