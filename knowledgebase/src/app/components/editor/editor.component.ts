import {Component, effect, input, model, OnDestroy, output, signal} from '@angular/core';
import {MarkdownComponent} from 'ngx-markdown';
import {Editor, NgxEditorComponent, NgxEditorMenuComponent, parseContent, Toolbar} from 'ngx-editor';
import {defaultMarkdownParser, defaultMarkdownSerializer, schema} from 'prosemirror-markdown';
import {FormsModule} from '@angular/forms';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {debounceTime} from 'rxjs';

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

  public currentContent = signal<string>('');

  public editor = new Editor({
    schema,
    history: true,
    keyboardShortcuts: true,
    inputRules: true,
    plugins: [],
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
      takeUntilDestroyed(),
      debounceTime(500),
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

  markdownToDoc(markdown: string) {
    return defaultMarkdownParser.parse(markdown || '');
  }

  docToMarkdown(doc: any): string {
    return defaultMarkdownSerializer.serialize(doc);
  }

  protected onChange(event: any) {
    const markdown = defaultMarkdownSerializer.serialize(
      parseContent(event, schema)
    );

    this.parsedMarkdown = markdown;
    this.contentChange.emit(markdown);
  }
}
