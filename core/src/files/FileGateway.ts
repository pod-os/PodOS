import { ResultAsync } from "neverthrow";
import { Thing } from "../thing";
import { Store } from "../Store";
import {
  FileFetcher,
  NewFile,
  NewFolder,
  NotCreated,
  SolidFile,
} from "../files";
import { HttpProblem, NetworkProblem } from "../problems";
import { LdpContainer } from "../ldp-container";
import { createFileLinkOperation } from "./createFileLinkOperation";

/**
 * Gateway for file-related operations on Solid Pods and the store.
 * @since 0.24.0
 */
export class FileGateway {
  private readonly store: Store;
  private readonly fileFetcher: FileFetcher;

  constructor(store: Store, fileFetcher: FileFetcher) {
    this.store = store;
    this.fileFetcher = fileFetcher;
  }

  /**
   * Fetch the contents of the given file
   * @param {string} url - URL identifying the file
   * @param {RequestInit} init - options passed to the fetch request
   * @returns {Promise<SolidFile>} An object representing the fetched file
   */
  async fetchFile(url: string, init?: RequestInit): Promise<SolidFile> {
    return this.fileFetcher.fetchFile(url, init);
  }

  /**
   * Updates the contents of a file (overrides old content with the given one)
   * @param file - The file to update
   * @param newContent - The content to put into the file, overriding all existing
   * @returns {Promise<Response>} The HTTP response
   */
  async putFile(file: SolidFile, newContent: string): Promise<Response> {
    const response = this.fileFetcher.putFile(file, newContent);
    void this.store.refreshDocument(file.url);
    return response;
  }

  createNewFile(
    container: LdpContainer,
    name: string | File,
  ): ResultAsync<NewFile, NotCreated> {
    return this.fileFetcher.createNewFile(container, name);
  }

  createNewFolder(
    container: LdpContainer,
    name: string,
  ): ResultAsync<NewFolder, NotCreated> {
    return this.fileFetcher.createNewFolder(container, name);
  }

  /**
   * Uploads a file and associates it with a thing.
   * The container is automatically derived from the thing's URI.
   * Uses schema:image as the predicate.
   *
   * @param thing - The thing to add the file to
   * @param predicateUri - The URI of the predicate to use
   * @param fileToUpload - The file to upload
   * @returns Result with the uploaded metadata (url, name, contentType) or error
   */
  uploadAndLinkFile(
    thing: Thing,
    predicateUri: string,
    fileToUpload: File,
  ): ResultAsync<NewFile, HttpProblem | NetworkProblem> {
    const container = this.getContainerFromThing(thing);

    return this.fileFetcher
      .createNewFile(container, fileToUpload)
      .andThen((file) => this.linkFileToThing(thing, predicateUri, file));
  }

  private linkFileToThing(
    thing: Thing,
    predicateUri: string,
    file: NewFile,
  ): ResultAsync<NewFile, NetworkProblem> {
    const operation = createFileLinkOperation(thing, predicateUri, file);

    return ResultAsync.fromPromise(
      this.store.executeUpdate(operation).then(() => file),
      () => ({
        type: "network" as const,
        title: "Failed to link file to thing",
      }),
    );
  }

  private getContainerFromThing(thing: Thing): LdpContainer {
    return this.store.get(thing.container().uri).assume(LdpContainer);
  }
}
