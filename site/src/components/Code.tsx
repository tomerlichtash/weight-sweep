import { snippets, TEXT, type Framework, type Name } from 'virtual:snippets';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const FRAMEWORKS: Record<Framework, string> = {
  html: 'HTML',
  react: 'React',
  vue: 'Vue',
  svelte: 'Svelte',
  angular: 'Angular',
};

/** What means something to one framework or another, as entities: those they all read alike. */
const inMarkup = (text: string) => text.replace(/[&<>{}`@\\]/g, (c) => `&#${c.charCodeAt(0)};`);

type Props = {
  name: Name;
  text: string;
  framework: Framework;
  onFramework: (framework: Framework) => void;
};

export const Code = ({ name, text, framework, onFramework }: Props) => (
  <Tabs value={framework} onValueChange={onFramework} className="mt-1">
    <TabsList>
      {Object.entries(FRAMEWORKS).map(([value, label]) => (
        <TabsTrigger key={value} value={value}>
          {label}
        </TabsTrigger>
      ))}
    </TabsList>
    {(Object.keys(FRAMEWORKS) as Framework[]).map((value) => {
      const html = snippets[name][value].replaceAll(TEXT, () =>
        inMarkup(text).replaceAll('&', '&amp;'),
      );
      return (
        <TabsContent key={value} value={value}>
          <div className="code grid gap-2" dangerouslySetInnerHTML={{ __html: html }} />
        </TabsContent>
      );
    })}
  </Tabs>
);
