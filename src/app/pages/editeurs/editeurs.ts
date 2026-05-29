// ============================================================================
//  editeurs.ts — Page "Éditeurs" : lister / créer / supprimer.
//  Montre un CRUD sur une 2e entité et illustre la règle onDelete: Restrict
//  (supprimer un éditeur qui a encore des jeux échouera, avec un message clair).
// ============================================================================

import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NexusService } from '../../services/nexus.service';
import type { EditeurListItem } from '../../models/nexus-models';

@Component({
  selector: 'app-editeurs',
  imports: [ReactiveFormsModule],
  templateUrl: './editeurs.html',
  styleUrl: './editeurs.css',
})
export class Editeurs implements OnInit {
  private readonly nexus = inject(NexusService);
  private readonly fb = inject(FormBuilder);

  readonly editeurs = signal<EditeurListItem[]>([]);
  readonly chargement = signal(true);
  readonly erreur = signal<string | null>(null);

  readonly formulaire = this.fb.group({
    nom: ['', Validators.required],
    pays: [''],
  });

  async ngOnInit(): Promise<void> {
    await this.charger();
  }

  async charger(): Promise<void> {
    this.chargement.set(true);
    try {
      this.editeurs.set(await this.nexus.listerEditeurs());
    } catch (err) {
      this.erreur.set(err instanceof Error ? err.message : 'Erreur de chargement.');
    } finally {
      this.chargement.set(false);
    }
  }

  async ajouter(): Promise<void> {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const v = this.formulaire.getRawValue();
    this.erreur.set(null);
    try {
      await this.nexus.creerEditeur({ nom: v.nom!, pays: v.pays || null });
      this.formulaire.reset();
      await this.charger();
    } catch (err) {
      this.erreur.set(err instanceof Error ? err.message : "Échec de l'ajout.");
    }
  }

  async supprimer(id: number): Promise<void> {
    if (!confirm('Supprimer cet éditeur ?')) return;
    this.erreur.set(null);
    try {
      await this.nexus.supprimerEditeur(id);
      await this.charger();
    } catch (err) {
      // Grâce à onDelete: Restrict, la base refuse si l'éditeur a des jeux.
      this.erreur.set(
        err instanceof Error
          ? 'Suppression impossible : cet éditeur possède encore des jeux (règle onDelete: Restrict).'
          : 'Échec de la suppression.',
      );
    }
  }
}
