import {Component, effect, input, model, OnDestroy, output, signal} from '@angular/core';
import {MarkdownComponent} from 'ngx-markdown';
import {Editor, NgxEditorComponent, NgxEditorMenuComponent, parseContent, Toolbar} from 'ngx-editor';
import {defaultMarkdownParser, defaultMarkdownSerializer, schema} from 'prosemirror-markdown';
import {FormsModule} from '@angular/forms';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {debounceTime} from 'rxjs';
import {CodeMirrorView} from 'prosemirror-codemirror-6';
import {minimalSetup} from 'codemirror';
import {html} from '@codemirror/lang-html';
import {javascript} from '@codemirror/lang-javascript';
import {java} from '@codemirror/lang-java';
import {css} from '@codemirror/lang-css';
import {Node as ProseMirrorNode} from 'prosemirror-model';
import {TextSelection} from 'prosemirror-state';

const codeLanguages = {
  html: {label: 'HTML', extension: html},
  js: {label: 'JavaScript', extension: javascript},
  java: {label: 'Java', extension: java},
  css: {label: 'CSS', extension: css},
};

type CodeLanguage = keyof typeof codeLanguages;

function isCodeLanguage(language: string): language is CodeLanguage {
  return Object.prototype.hasOwnProperty.call(codeLanguages, language);
}

@Component({
  selector: 'app-editor',
  imports: [
    MarkdownComponent,
    NgxEditorComponent,
    NgxEditorMenuComponent,
    FormsModule
  ],
  templateUrl: './editor.component.html',
  styleUrl: './editor.component.scss'
})
export class EditorComponent implements OnDestroy {

  title = model<string>();
  content = input<string>();
  contentChange = output<string>();
  showPreview = signal<boolean>(true);
  protected readonly codeLanguages = Object.entries(codeLanguages).map(([value, language]) => ({
    value,
    label: language.label,
  }));


  public readonly toolbar: Toolbar = [
    ['bold', 'italic'],
    // ['underline', 'strike'],//not available for markdown
    ['code', 'blockquote'],
    ['ordered_list', 'bullet_list'],
    [{heading: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']}],
    ['link', 'image'],
    ['horizontal_rule', 'format_clear'],
    ['undo', 'redo'],
  ];

  public currentContent = signal<Record<string, unknown> | string>('');

  public editor = new Editor({
    schema,
    history: true,
    keyboardShortcuts: true,
    inputRules: true,
    plugins: [],
    nodeViews: {
      code_block: (node, view, getPos) => {
        const language = node.attrs['params'].trim().split(/\s+/)[0];
        const extension = isCodeLanguage(language)
          ? codeLanguages[language].extension()
          : language === 'javascript' ? javascript() : [];
        const codeMirror = new CodeMirrorView({
          node,
          view,
          getPos,
          cmOptions: {extensions: [minimalSetup, extension]},
        });
        const update = codeMirror.update.bind(codeMirror);
        codeMirror.update = updatedNode =>
          updatedNode.attrs['params'] === codeMirror.node.attrs['params'] && update(updatedNode);
        return codeMirror;
      },
    },
  });

  parsedMarkdown = '';

  constructor() {
    effect(() => {
      const markdown = this.content() ?? '';
      if (markdown === this.parsedMarkdown) {
        return;
      }

      this.parsedMarkdown = markdown;
      this.currentContent.set(this.markdownToDoc(markdown).toJSON());
    });

    this.editor.valueChanges.pipe(
      debounceTime(500),
      takeUntilDestroyed(),
    ).subscribe(event => {
      this.parsedMarkdown = this.docToMarkdown(parseContent(event, schema));
      this.contentChange.emit(this.parsedMarkdown);
    })
  }

  ngOnDestroy() {
    this.editor?.destroy();
  }

  protected togglePreview() {
    this.showPreview.update(showPreview => !showPreview);
  }

  protected insertCodeBlock(language: string) {
    if (!isCodeLanguage(language)) {
      throw new Error(`Unsupported code language: ${language}`);
    }

    const {view} = this.editor;
    const codeBlock = schema.nodes['code_block'].create({params: language});
    const {$from} = view.state.selection;
    const transaction = $from.parent.type === codeBlock.type
      ? view.state.tr.insert($from.after(), codeBlock)
      : view.state.tr.replaceSelectionWith(codeBlock);
    let codeBlockPosition = -1;
    transaction.doc.descendants((node, position) => {
      if (node === codeBlock) {
        codeBlockPosition = position;
        return false;
      }
      return true;
    });
    if (codeBlockPosition >= 0) {
      const afterCodeBlock = codeBlockPosition + codeBlock.nodeSize;
      if (transaction.doc.nodeAt(afterCodeBlock)?.type.name !== 'paragraph') {
        transaction.insert(afterCodeBlock, schema.nodes['paragraph'].create());
      }
      transaction.setSelection(TextSelection.create(transaction.doc, codeBlockPosition + 1));
    }
    view.dispatch(transaction.scrollIntoView());
    view.focus();
  }

  markdownToDoc(markdown: string) {
    return defaultMarkdownParser.parse(markdown || '');
  }

  docToMarkdown(doc: ProseMirrorNode): string {
    return defaultMarkdownSerializer.serialize(doc);
  }

  protected onChange(event: Record<string, unknown> | string) {
    const markdown = defaultMarkdownSerializer.serialize(
      parseContent(event, schema)
    );

    this.parsedMarkdown = markdown;
    this.contentChange.emit(markdown);
  }
}
