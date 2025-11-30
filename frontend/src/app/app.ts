import { Component, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { TodoService } from './services/todo.service';
import { Todo } from './models/todo.model';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-root',
  imports: [CommonModule, MatIconModule, MatButtonModule],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  todos = signal<Todo[]>([]);
  isLoading = signal(true);
  isDark = signal(window.matchMedia('(prefers-color-scheme: dark)').matches);
  editingId = signal<number | null>(null); // Only number or null

  constructor(private todoService: TodoService) {
    this.loadTodos();

    // Auto dark mode
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', e => this.isDark.set(e.matches));
    effect(() => document.documentElement.dataset['theme'] = this.isDark() ? 'dark' : 'light');
  }

  loadTodos() {
    this.todoService.getTodos().subscribe({
      next: (data) => {
        this.todos.set(data);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  addTodo(title: string) {
    if (!title.trim()) return;
    this.todoService.addTodo({ title, completed: false }).subscribe(todo => {
      this.todos.update(t => [...t, todo]);
    });
  }

  toggle(todo: Todo) {
    if (this.editingId() === todo.id) return; // Prevent toggle while editing
    
    this.todoService.updateTodo({ ...todo, completed: !todo.completed }).subscribe(() => {
      this.todos.update(t => t.map(x => x.id === todo.id ? { ...x, completed: !x.completed } : x));
    });
  }

  delete(id?: number) {
    if (!id) return;
    this.todoService.deleteTodo(id).subscribe(() => {
      this.todos.update(t => t.filter(x => x.id !== id));
    });
  }

  toggleTheme() {
    this.isDark.set(!this.isDark());
  }

  // Edit functionality - FIXED
  startEdit(todo: Todo) {
    if (!todo.id) return; // Check if id exists
    this.editingId.set(todo.id);
    // Focus will be handled after view update
    setTimeout(() => {
      const input = document.querySelector('.edit-input') as HTMLInputElement;
      if (input) {
        input.focus();
        input.select();
      }
    });
  }

  cancelEdit() {
    this.editingId.set(null);
  }

  saveEdit(todo: Todo, newTitle: string) {
    if (!newTitle.trim()) {
      // If empty, delete the todo or keep original
      this.cancelEdit();
      return;
    }

    if (newTitle === todo.title) {
      // No changes, just cancel edit
      this.cancelEdit();
      return;
    }

    this.todoService.updateTodo({ ...todo, title: newTitle }).subscribe({
      next: (updatedTodo) => {
        this.todos.update(t => t.map(x => x.id === todo.id ? updatedTodo : x));
        this.editingId.set(null);
      },
      error: (error) => {
        console.error('Error updating todo:', error);
        this.editingId.set(null);
      }
    });
  }
}